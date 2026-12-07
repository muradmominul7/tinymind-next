import { pick } from "@/lib/account";

// Helpers of the RMA (return and cancel request) pages.

// The two ways a request can be raised, and the two package conditions; the same values Bagisto accepts.
export const RESOLUTIONS = ["return", "cancel_items"];
export const PACKAGE_CONDITIONS = ["open", "packed"];

// What the customer can do with a request that already exists.
export const RMA_ACTIONS = ["cancel", "close", "reopen"];

// "12", 12 or "/api/shop/returns/12" -> "12"
export const rmaIdOf = (item) => String(item?.id ?? "").split("/").pop();

// The default titles of the nine RMA statuses (Bagisto stores them in English; the older ones are kept too).
// A status that still has its default title is shown in the language of the page; a title the shop owner
// changed in the admin is shown as it is.
const DEFAULT_STATUS_TITLES = {
  1: ["Pending Review", "Pending"],
  2: ["Approved", "Accept"],
  3: ["Awaiting Return", "Awaiting"],
  4: ["Return In Transit", "Dispatched Package"],
  5: ["Refunded", "Received Package"],
  6: ["Solved"],
  7: ["Request Declined", "Declined"],
  8: ["Item Canceled"],
  9: ["Request Canceled", "Canceled"],
};

// names: rma.statusNames of the page's language, keyed by the status id.
export function statusName(id, title, names) {
  const own = names?.[id];

  return own && DEFAULT_STATUS_TITLES[id]?.includes(String(title ?? "")) ? own : String(title ?? "");
}

// The colour of a status comes from Bagisto; only a hex colour is used.
export const safeColor = (value) => (/^#[0-9a-fA-F]{3,8}$/.test(String(value ?? "")) ? String(value) : "#07335a");

// One request of the list or the detail, with the names Bagisto uses in either spelling.
export function readReturn(raw) {
  const item = raw?.item ?? null;

  return {
    id: rmaIdOf(raw),
    orderId: String(pick(raw, "orderId", "order_id") ?? ""),
    orderNumber: String(pick(raw, "orderIncrementId", "order_increment_id") ?? ""),
    statusId: Number(pick(raw, "statusId", "status_id") ?? 0),
    statusTitle: String(pick(raw, "statusTitle", "status_title") ?? ""),
    statusColor: safeColor(pick(raw, "statusColor", "status_color")),
    condition: String(pick(raw, "packageCondition", "package_condition") ?? ""),
    information: String(pick(raw, "information") ?? ""),
    canClose: pick(raw, "canClose", "can_close") === true,
    canReopen: pick(raw, "canReopen", "can_reopen") === true,
    isExpired: pick(raw, "isExpired", "is_expired") === true,
    createdAt: String(pick(raw, "createdAt", "created_at") ?? ""),
    item: item
      ? {
          name: String(pick(item, "name") ?? ""),
          sku: String(pick(item, "sku") ?? ""),
          quantity: Number(pick(item, "quantity") ?? 0),
          resolution: String(pick(item, "resolution") ?? ""),
          reason: String(pick(item, "reason") ?? ""),
        }
      : null,
    custom: (Array.isArray(pick(raw, "customAttributes", "custom_attributes")) ? pick(raw, "customAttributes", "custom_attributes") : [])
      .map((field) => ({
        label: String(pick(field, "label", "code") ?? ""),
        value: Array.isArray(field?.value) ? field.value.join(", ") : String(field?.value ?? ""),
      }))
      .filter((field) => field.label && field.value),
  };
}
