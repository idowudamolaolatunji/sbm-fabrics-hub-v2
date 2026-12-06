// The list a shopper opened a product from (the shop grid with its current filter),
// so the product page's Previous / Next buttons walk the same products in the same
// order. Kept for the browser tab only.

const KEY = "sbm:browse";

export type BrowseList = { ids: string[]; label: string };

export function saveBrowseList(list: BrowseList): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Private mode or storage full: Next falls back to the product's category.
  }
}

export function readBrowseList(): BrowseList | null {
  try {
    const list = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as BrowseList | null;
    return list && Array.isArray(list.ids) && typeof list.label === "string" ? list : null;
  } catch {
    return null;
  }
}
