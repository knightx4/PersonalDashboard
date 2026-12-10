'use client';

import { useActionState } from 'react';
import {
  priceOneItem,
  searchItemPrice,
  setSellPrice,
  type PriceSearchState,
  type SellActionState,
} from '@/app/shopping/sell/actions';
import { Button } from '@/components/ui/button';
import { CardSection } from '@/components/ui/card';
import { FieldError, Input } from '@/components/ui/field';
import { linkVariants } from '@/components/ui/link';
import { ValueList, ValueRow } from '@/components/ui/value-row';
import { cn } from '@/lib/cn';
import { formatCentsAsDollarsInput, formatMoney } from '@/lib/money';
import type { ItemSellQuote } from '@/lib/sell/item-quote';
import { formatRange } from '@/lib/sell/price-evidence';
import { PriceEvidenceDetail } from './price-evidence-detail';
import type { SellPath } from '@/lib/sell/route';
import { BilledPress } from '@/app/shopping/sell/billed-press';

const PATH_LABEL: Record<SellPath, string> = {
  list_individually: 'List individually',
  lot: 'Lot together',
  buyback: 'Buyback vendor',
  donate: 'Donate',
};

const initial: SellActionState = {};
const initialSearch: PriceSearchState = {};

/** The button says which source it is about to hit, because they differ a lot. */
const SEARCH_LABEL: Record<string, string> = {
  ebay_browse: 'Search eBay',
  web_estimate: 'Search the web',
};


/**
 * What this one item is worth, and the button that finds out.
 *
 * The shelf-wide assistant at /shopping/sell prices everything at once; this
 * answers the same question for the item you are looking at, without making
 * you go and find it in a list.
 */
export function ItemSellPanel({
  itemId,
  quote,
}: {
  itemId: string;
  quote: ItemSellQuote;
}) {
  const [priceState, priceAction, pricePending] = useActionState(priceOneItem, initial);
  const [searchState, searchAction, searchPending] = useActionState(
    searchItemPrice,
    initialSearch,
  );
  const [manualState, manualAction, manualPending] = useActionState(setSellPrice, initial);

  const price = quote.expectedSelfListCents;
  const searchLabel = SEARCH_LABEL[quote.priceSource] ?? 'Search for a price';

  // Only a web estimate is billed; a catalog lookup costs nothing.
  const billed = quote.priceSource === 'web_estimate';

  return (
    <CardSection
      title="Sell"
      action={
        quote.priceSource !== 'none' ? (
          <div className="flex flex-wrap items-center gap-2">
            {/* Always offered: a title search needs no confirmed edition, so
                this is the one button that works on an unpriceable item. */}
            <form action={searchAction}>
              <input type="hidden" name="inventory_item_id" value={itemId} />
              <BilledPress
                billed={billed}
                type="submit"
                size="sm"
                variant="secondary"
                pending={searchPending}
                paid="app/shopping/sell/actions.ts#searchItemPrice"
                count={1}
                what="Cost of the search"
              >
                {searchPending ? 'Searching…' : searchLabel}
              </BilledPress>
            </form>
            <form action={priceAction}>
              <input type="hidden" name="inventory_item_id" value={itemId} />
              <BilledPress
                billed={billed}
                type="submit"
                size="sm"
                pending={pricePending}
                paid="app/shopping/sell/actions.ts#priceOneItem"
                count={1}
                what="Cost of pricing it"
              >
                {pricePending ? 'Pricing…' : price == null ? 'Price it' : 'Price it again'}
              </BilledPress>
            </form>
          </div>
        ) : undefined
      }
    >
      <div className="space-y-3">
      <p className="text-ui text-ink-muted">
        {quote.kind === 'game'
          ? 'Asking prices for the same game, less eBay fees, shipping and effort.'
          : quote.kind === 'book'
            ? 'Asking prices for the same edition, less eBay fees, shipping and effort.'
            : 'Asking prices for the same thing, less eBay fees, shipping and effort.'}
      </p>

      {/* What the search came back with is a sentence and a button, not a
          panel: it sits inside the Sell card, which is the grouping, and the
          listings behind it fold underneath. A box here was the third frame
          in from the page. Law 11. */}
      {searchState.query && (
        <div className="flex flex-wrap items-center gap-2 text-ui">
          <span className={searchState.foundCents == null ? 'text-ink-muted' : 'text-ink'}>
            {searchState.foundCents == null
              ? `Nothing comparable is listed for “${searchState.query}”.`
              : `Asking about ${formatMoney(searchState.foundCents)} for “${searchState.query}”.`}
          </span>
          {searchState.foundCents != null && (
            <form action={manualAction}>
              <input type="hidden" name="inventory_item_id" value={itemId} />
              <input
                type="hidden"
                name="price"
                value={formatCentsAsDollarsInput(searchState.foundCents)}
              />
              <Button type="submit" size="sm" variant="secondary" pending={manualPending} pendingLabel="Saving…">
                Use this price
              </Button>
            </form>
          )}
        </div>
      )}
      {/* A search writes nothing, so this is the only place its listings
          appear — worth showing before the number is accepted, not after. */}
      {searchState.evidence && <PriceEvidenceDetail evidence={searchState.evidence} />}
      <FieldError>{searchState.error}</FieldError>

      {quote.priceSource === 'none' ? (
        <p className="text-ui text-ink-muted">
          No price source is configured, so prices can only be set by hand.
        </p>
      ) : quote.needsConfirmation ? (
        <p className="text-ui text-ink-muted">
          Priced on the title, because which{' '}
          {quote.kind === 'game' ? 'box' : 'edition'} this is has not been confirmed in{' '}
          {quote.kind === 'game' ? 'Game details' : 'Book details'} above.
        </p>
      ) : null}

      <ValueList>
        <ValueRow
          label="Expected price"
          value={
            <>
              <span className="tabular font-medium">
                {price != null ? formatMoney(price) : 'Not priced yet'}
              </span>
              {price != null && (
                <span className="ml-2 text-small text-ink-muted">
                  {quote.priceIsManual
                    ? 'your price'
                    : quote.priceSource === 'web_estimate'
                      ? 'web estimate'
                      : 'eBay asks'}
                  {quote.quoteIsStale ? ' · out of date' : ''}
                </span>
              )}
              {quote.evidence && (
                <span className="ml-2 tabular text-small text-ink-muted">
                  {formatRange(quote.evidence.lowCents, quote.evidence.highCents, formatMoney)}
                </span>
              )}
            </>
          }
        />
        <ValueRow
          label="Net if you list it"
          value={
            quote.netSelfCents != null ? (
              <span className="tabular font-medium">{formatMoney(quote.netSelfCents)}</span>
            ) : null
          }
        />
        {quote.buyback && (
          <ValueRow
            label="Buyback"
            value={
              <>
                <span className="tabular">
                  {formatMoney(quote.netBuybackCents ?? quote.buyback.cents)}
                </span>
                {quote.buyback.url ? (
                  <a
                    href={quote.buyback.url}
                    target="_blank"
                    rel="noreferrer"
                    className={cn('ml-2 text-small', linkVariants())}
                  >
                    {quote.buyback.vendor}
                  </a>
                ) : (
                  <span className="ml-2 text-small text-ink-muted">{quote.buyback.vendor}</span>
                )}
              </>
            }
          />
        )}
        {quote.path && (
          <ValueRow
            label="Suggested"
            value={
              <>
                <span className="font-medium">{PATH_LABEL[quote.path]}</span>{' '}
                <span className="text-ink-muted">{quote.reason}</span>
                {quote.path === 'donate' && quote.donateFmvCents > 0 && (
                  <span className="ml-2 text-small text-ink-muted">
                    FMV hint {formatMoney(quote.donateFmvCents)} (not tax advice)
                  </span>
                )}
              </>
            }
          />
        )}
      </ValueList>

      {quote.evidence && <PriceEvidenceDetail evidence={quote.evidence} />}

      <form action={manualAction} className="flex flex-wrap items-end gap-2 border-t border-border pt-3">
        <input type="hidden" name="inventory_item_id" value={itemId} />
        <Input
          name="price"
          defaultValue={
            quote.priceIsManual && price != null ? formatCentsAsDollarsInput(price) : ''
          }
          placeholder="Own price"
          className="w-28"
          aria-label="Price you found yourself"
        />
        <Button type="submit" size="sm" variant="secondary" pending={manualPending}>
          {manualPending ? 'Saving…' : 'Set price'}
        </Button>
        <span className="text-small text-ink-muted">Beats any lookup; clear it to go back.</span>
      </form>

      {(priceState.message || manualState.message) && (
        <p className="text-body text-positive">{priceState.message ?? manualState.message}</p>
      )}
      <FieldError>{priceState.error ?? manualState.error}</FieldError>
      </div>
    </CardSection>
  );
}
