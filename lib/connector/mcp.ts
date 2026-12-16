import { fromJsonSchema, type CallToolResult, type McpServer } from '@modelcontextprotocol/server';
import { createMcpHandler, generateProtectedResourceMetadata, getPublicOrigin } from 'mcp-handler';
import type { AskToolResult, SchemaClient } from '@/lib/ask/db';
import { IN_APP_ONLY_TOOLS, executeAskTool } from '@/lib/ask/tools';
import { dashToolsOf } from '@/lib/dash/registry';
import type { ConnectorAccess } from './access';
import { checkConnectorRate, recordConnectorCall, type ConnectorCall } from './calls';
import type { ConnectorRefusal } from './token';
import { CONNECTOR_WRITE_TOOLS, runConnectorWrite, type ConnectorWriteContext, type ConnectorWriteTool } from './writes';

/**
 * The connector's MCP server (plan #1256): Dash's read lookups offered
 * to a Claude app over Streamable HTTP at /api/mcp, stateless, one server per
 * request. The route verifies the token with connectorAccess() and hands the
 * result in here; every tool call is then capped, run and logged as the
 * token's holder.
 *
 * Beside the lookups, a few named Learn writes (plan #1808, lib/connector/
 * writes.ts). The token still cannot write; the route hands in `write`, which
 * makes the service-role context those tools run on for the verified person.
 *
 * Nothing here reads the environment or makes a client, so the tests drive
 * the whole handler with a stubbed access and a stubbed database.
 */

export const MCP_PATH = '/api/mcp';
const METADATA_PATH = '/.well-known/oauth-protected-resource';

/** The paths the protected resource metadata is served at: the one the 401 names, and the bare one clients fall back to. */
export const RESOURCE_METADATA_PATHS = [`${METADATA_PATH}${MCP_PATH}`, METADATA_PATH] as const;

/** The server's resource identifier (RFC 9728): the MCP endpoint's own URL. */
export function resourceUrl(origin: string): string {
  return `${origin}${MCP_PATH}`;
}

/** Where the 401 tells a client to read how this server signs in. */
export function resourceMetadataUrl(origin: string): string {
  return `${origin}${RESOURCE_METADATA_PATHS[0]}`;
}

function quoted(value: string): string {
  return `"${value.replace(/["\\]/g, '')}"`;
}

/**
 * The 401 for a request without a usable token. The WWW-Authenticate header
 * is what sends a client to the metadata, and from there to the sign-in; a
 * missing token gets no error code, as RFC 6750 asks.
 */
export function unauthorizedResponse(origin: string, refusal: ConnectorRefusal): Response {
  const params = [
    ...(refusal.reason === 'missing'
      ? []
      : [`error="invalid_token"`, `error_description=${quoted(refusal.error)}`]),
    `resource_metadata=${quoted(resourceMetadataUrl(origin))}`,
  ];
  return Response.json(
    { error: refusal.reason === 'missing' ? 'unauthorized' : 'invalid_token', error_description: refusal.error },
    {
      status: 401,
      headers: { 'WWW-Authenticate': `Bearer ${params.join(', ')}`, 'Cache-Control': 'no-store' },
    },
  );
}

const METADATA_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': '*',
  'Cache-Control': 'max-age=3600',
};

/**
 * The protected resource metadata (RFC 9728): this server's identifier and
 * the Supabase auth server that issues its tokens. `authServer` is the
 * issuer, `https://<ref>.supabase.co/auth/v1`, whose own metadata lives at
 * /.well-known/oauth-authorization-server/auth/v1 on that host.
 */
export function protectedResourceResponse(request: Request, authServer: string): Response {
  const metadata = generateProtectedResourceMetadata({
    authServerUrls: [authServer],
    resourceUrl: resourceUrl(getPublicOrigin(request)),
    additionalMetadata: { resource_name: 'Dash', bearer_methods_supported: ['header'] },
  });
  return Response.json(metadata, { headers: METADATA_HEADERS });
}

export function metadataOptionsResponse(): Response {
  return new Response(null, { status: 204, headers: { ...METADATA_HEADERS, 'Access-Control-Max-Age': '86400' } });
}

/**
 * A verified caller, as the tool calls need it: what connectorAccess built on
 * the token, plus `log`, the service-role core client its calls are recorded
 * through.
 */
export type ConnectorSession = Extract<ConnectorAccess, { ok: true }> & {
  log: SchemaClient;
  /** The service-role context a write runs on, for this person. Absent: the writes are refused. */
  write?: (userId: string) => ConnectorWriteContext;
};

/** A lookup's result with each link made absolute, so it opens from wherever the client shows it. */
function withAbsoluteLinks(result: Extract<AskToolResult, { ok: true }>, origin: string) {
  // A lookup's matched set is for Dash's own writes (lib/dash/sets.ts), which the connector has no use for.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { matchedSet, ...shown } = result;
  return { ...shown, rows: result.rows.map((row) => ({ ...row, href: `${origin}${row.href}` })) };
}

function text(value: string, isError = false): CallToolResult {
  return { content: [{ type: 'text', text: value }], ...(isError ? { isError: true } : {}) };
}

/**
 * The one place a connector call is written to the log. The token itself
 * cannot write (plan #1257: the database makes any request carrying a
 * client_id claim read-only), so the row goes in through `log`, the
 * service-role core client the route hands over. That client passes no RLS,
 * so the row's user is the verified caller's and nothing the client sent.
 */
function logCall(log: SchemaClient, call: ConnectorCall): Promise<void> {
  return recordConnectorCall(log, call);
}

/**
 * One tool call: the cap first, then the lookup, then the log. A refused or
 * failed call is still logged, and comes back as a tool error the model can
 * read. A failed log write throws, so no call is answered unrecorded.
 */
export async function runConnectorTool(
  session: ConnectorSession,
  tool: string,
  input: unknown,
  origin: string,
  now?: number,
): Promise<CallToolResult> {
  const { caller, core, ctx, log } = session;
  const who = { userId: caller.userId, clientId: caller.clientId, tool, input };

  const rate = await checkConnectorRate(core, caller.userId, now);
  if (!rate.ok) {
    await logCall(log, { ...who, limited: rate.message });
    return text(rate.message, true);
  }

  const result = (IN_APP_ONLY_TOOLS as readonly string[]).includes(tool)
    ? ({ ok: false, error: `There is no tool called ${tool}.` } as const)
    : await executeAskTool(tool, input, ctx);
  await logCall(log, { ...who, result });
  return result.ok ? text(JSON.stringify(withAbsoluteLinks(result, origin))) : text(result.error, true);
}

/**
 * One write call, the way runConnectorTool runs a lookup: the cap, the write,
 * then the log. Rows come back with absolute links. Unlike a lookup, a write
 * whose log fails still answers with what it changed.
 */
export async function runConnectorWriteTool(
  session: ConnectorSession,
  tool: ConnectorWriteTool,
  input: unknown,
  origin: string,
  now?: number,
): Promise<CallToolResult> {
  const { caller, core, log } = session;
  const who = { userId: caller.userId, clientId: caller.clientId, tool: tool.definition.name, input };

  const rate = await checkConnectorRate(core, caller.userId, now);
  if (!rate.ok) {
    await logCall(log, { ...who, limited: rate.message });
    return text(rate.message, true);
  }

  const { enabledModules, today, timezone } = session.ctx;
  const result = session.write
    ? await runConnectorWrite(tool, { ...session.write(caller.userId), account: { enabledModules, today, timezone }, lookups: session.ctx }, input)
    : ({ ok: false, error: 'Changes cannot be made through this connection.' } as const);
  // The change is made by now, so a failed log must not turn it into an
  // error: the client would report it failed and may make it again. A lookup
  // has nothing to repeat, so it keeps the throw.
  try {
    await logCall(log, { ...who, result });
  } catch (error) {
    console.error(`connector write ${who.tool} was not logged`, error);
  }
  return result.ok ? text(JSON.stringify(withAbsoluteLinks(result, origin))) : text(result.error, true);
}

/** Where the verified session rides from the route to the tool calls. */
const SESSION_KEY = 'connectorSession';

function sessionOf(extra: Record<string, unknown> | undefined): ConnectorSession {
  const session = extra?.[SESSION_KEY] as ConnectorSession | undefined;
  // The route only calls the handler with a verified session; reaching here without one is a bug.
  if (!session) throw new Error('The connector call arrived without a verified token.');
  return session;
}

/** The lookups the connector offers: every lookup in Dash's registry but the ones kept in the app. */
export const CONNECTOR_TOOLS = dashToolsOf('lookup')
  .filter((tool) => !tool.inAppOnly)
  .map((tool) => tool.definition);

/** The lookups as MCP tools, with Ask Dash's own descriptions and input schemas. */
export function registerAskTools(server: McpServer): void {
  for (const tool of CONNECTOR_TOOLS) {
    server.registerTool(
      tool.name,
      {
        description: tool.description,
        inputSchema: fromJsonSchema<Record<string, unknown>>(tool.input_schema as Parameters<typeof fromJsonSchema>[0]),
        annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
      },
      async (args, ctx) => {
        const origin = ctx.http?.req ? getPublicOrigin(ctx.http.req) : '';
        return runConnectorTool(sessionOf(ctx.http?.authInfo?.extra), tool.name, args, origin);
      },
    );
  }
  for (const tool of CONNECTOR_WRITE_TOOLS) {
    server.registerTool(
      tool.definition.name,
      {
        description: tool.definition.description,
        inputSchema: fromJsonSchema<Record<string, unknown>>(tool.definition.input_schema as Parameters<typeof fromJsonSchema>[0]),
        // Adds and updates the person's own rows, each listed on Home with an Undo.
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      },
      async (args, ctx) => {
        const origin = ctx.http?.req ? getPublicOrigin(ctx.http.req) : '';
        return runConnectorWriteTool(sessionOf(ctx.http?.authInfo?.extra), tool, args, origin);
      },
    );
  }
}

const handler = createMcpHandler(registerAskTools, {
  serverInfo: { name: 'Dash', version: '1.0.0' },
  // The tool list is fixed for a deployment, so the server says it never
  // changes. registerTool would otherwise advertise listChanged, and the SDK
  // then holds each client's subscriptions/listen POST open as an SSE stream
  // with nothing ever sent on it: 502 production calls ran to Vercel's 300 s
  // limit that way. Without it, a listen is acknowledged and closed at once.
  capabilities: { tools: { listChanged: false } },
  instructions:
    "Lookups over the person's own dashboard: their orders and spending, job applications, todos, goals, Obsidian vault notes, their Learn reading list and what they have studied, and what they have written about a topic anywhere in it. Every row comes back with a link to its page in the dashboard. Three tools change Learn: add_to_reading_list when they ask to save something to read, log_learning when they ask to record what a conversation covered, and mark_read when they say they finished something. Three more save what they ask you to: add_quick_note for a quick thought, add_idea for an idea for the app, and add_job_lead for a job from its posting link. Seven change Goals: add_goal for a new goal, add_goal_step for a step under one, close_goal_step when they finish a step, set_goal_done_when for the line that says when a goal is finished, change_goal_area to add, rename, reorder or archive an area, change_goal to reword, date, move, archive, close, park, reopen or approve a goal, and change_goal_step to edit, drop, reopen, block, move or archive a step, move it to another goal, put it on Todo, count it towards another goal, make it wait on another, or set it aside until a later day. One, take_on_for_goal, hands one of their goals a question for Dash to work out in a run of its own, when they ask for something to be figured out for a goal; they get a notification that opens the goal at the answer, so tell them that rather than answering it yourself. Three more set a goal's measure (change_goal_number), its links to Learn or the job search and the readings, events, saved products and contacts it lists (change_goal_link), and an information step's questions, rows and document kinds (change_goal_form), and change_goals_inbox snoozes a row on the Goals Inbox or records whether they went to an event. Six more make the other Learn changes they ask for: change_reading, add_learn_track, add_track_reading, reword_concept, add_concept_note and change_video. add_to_brief adds what a conversation found to one of their research briefs, with the sources it rests on, and attach_vault_note attaches a vault note to the notes of one of their essays. One, research_topic, starts research on a topic they say they want to learn about: look for why they want it with recall first, ask them one question about why only if that finds nothing, never a second, then call it without asking them to confirm, and answer with the sub-questions it returns and the link to the brief. Nine change Todo: add_todo for a new todo, change_todo to rename one or move it to another day, close_todo to tick one off, edit_todo, add_todo_item, link_todo, add_event, change_event and change_agenda_row, which finishes, puts off or dismisses a row from another workspace on the Todo agenda that the agenda lookup lists. Two record the places they have lived: add_place and change_place. One, save_job, adds or corrects a job on their Work & school tab. One, set_detail, sets a field they named themselves on their Details tab. One, talk_to_advisor, talks to one of their advisors alone and returns that advisor's reply, in character with their memory: use it when they ask to talk to, ask or hear from an advisor by name, and pass the chat_id back to go on with the same talk. One, ask_board, puts a question to their council of mentors on the Council tab, queued for Sunday's meeting, or convening one now only when they say so. One, save_about_me, saves something they said about themselves in this conversation (how they think or decide, what they want, a decision and its real reason) in their words, for Dash's insights about them; use it when they ask, or when their own instructions ask you to save such moments. Five more work with news and watches: mark_issue_unread, save_story, send_story_to_learn, make_todo_from_story and stop_watch. Twelve change Shopping: change_items for many items at once, mark_returned for an item they sent back, change_item for one item's details, item_lists for their lists, add_items for things they own, change_saved_item for their saved-for-later list, add_order for an order they describe or a receipt, order_item_tags for the tags on an order's lines, review_orders for the review queue and deleted orders, change_recurring for their recurring payments, return_window for how long a shop gives them to return things, and change_person for the people they shop for. Seven change the vault: write_vault_note, edit_vault_note, add_vault_image (a picture from a thread saved into the vault and embedded in a note), rename_vault_note, file_quick_note, rename_theme and rename_maya_question; save_transcript and change_course keep a transcript and correct a course on Work & school. Twenty change Jobs: change_role, change_application, add_role_note for a note on a role, move_roles to move many roles to one stage or archive them, add_application_questions to add the questions an application asks, save_answer to save, keep, approve or mark submitted an answer to one, set_default_answer to make an answer the one reused for a question everywhere, add_company to add a company from scratch, change_company for a company's name or details, merge_roles to fold duplicate roles into one, change_reminder to finish, put off, reword, move or link a reminder to an email, change_waiting to finish or put off a row waiting on them, change_role_email to link an email to a role, turn a suggested one down or take one off, review_application to confirm or reopen an application in Jobs review, review_events to acknowledge flagged events or flag them again, review_emails to dismiss emails waiting there or bring dismissed ones back, add_role_from_email to make a new role from an email waiting there and link it, change_contact to add or correct a contact, change_touch to log, correct or mark answered a touch in the outreach log, and mark_suggestion_sent when they have messaged a person Dash suggested; nothing is sent by these. Five more keep their job search material: add_evidence for a story in their evidence bank, add_resume_version and attach_resume_pdf for a resume version and its PDF (one they sent Dash), change_career_thought to write or reword a career goals entry, and add_discovered_company to add a startup Find discovered to their companies. Five work a role's interviews: add_interview_round to add a round, write_prep_note to write a round's prep note (it spends a model run, so only when they ask), change_interview to correct an interview's kind, status, date or notes, change_interviewer to name who interviewed them or take someone off, and change_interview_round to rename, renumber or write notes on a round, gather rounds into one, split an interview out or take an email off a round. change_goal_list keeps a goal's own lists and their rows, including a row read from a pasted product link, change_goal_dashboard adds, moves or takes off a tile on a goal's dashboard when they ask for one in their own words, and log_hours logs hours they spent on a goal or step on a day. Three change Dev: suggest_post saves a new X post draft, rewrite_post rewrites one, and add_project adds a GitHub repository as a project. Every change is listed on Home in Dash with an Undo. Five more are for a Claude Code session working in a thread the person opened from Chat or a project page: reply_in_thread writes a reply, a status line, a mockup link or a question with two to four options into the thread, read_thread reads what was written and answered since a point, and propose_feature, add_plan_step and write_decision write proposed rows on the plan, in the thread's own project. One more is for a Claude Code session working for them: report_progress says what the session is doing, and what it needs from them while it waits, for the project page and Dev to show; it is not listed on Home.",
});

/**
 * Answer one request to /api/mcp. `access` is connectorAccess on the request's
 * Authorization header; a refusal is the 401 that starts the sign-in. `log`
 * makes the service-role core client the calls are recorded through, and is
 * only called once the token has been verified. `write` makes the context the
 * Learn writes run on for the verified person; without it they are refused.
 */
export async function serveMcp(
  request: Request,
  access: (authorization: string | null) => Promise<ConnectorAccess>,
  log: () => SchemaClient,
  write?: (userId: string) => ConnectorWriteContext,
): Promise<Response> {
  const origin = getPublicOrigin(request);
  const granted = await access(request.headers.get('authorization'));
  if (!granted.ok) return unauthorizedResponse(origin, granted);
  const verdict: ConnectorSession = { ...granted, log: log(), ...(write ? { write } : {}) };

  request.auth = {
    token: '',
    clientId: verdict.caller.clientId,
    scopes: [],
    resource: new URL(resourceUrl(origin)),
    extra: { [SESSION_KEY]: verdict },
  };
  return handler(request);
}
