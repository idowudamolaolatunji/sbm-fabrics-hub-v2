import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

// Payment state, set only by Paystack confirmation (src/server/paystack.ts).
export const ORDER_STATUSES = ["pending", "paid", "failed"] as const;
// What the admin sets once an order is paid.
export const FULFILLMENT_STATUSES = ["pending", "fulfilled", "returned"] as const;

// Snapshot of each line at checkout time, so later price or name edits never
// change what a past order says was bought.
const OrderItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    imageUrl: { type: String, default: null },
    unit: { type: String, default: null },
    unitPrice: { type: Number, required: true }, // naira for one unit, after any discount (may be fractional)
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true }, // naira
  },
  { _id: false },
);

const OrderSchema = new Schema(
  {
    // Also the Paystack transaction reference.
    reference: { type: String, required: true, unique: true },
    status: { type: String, enum: ORDER_STATUSES, required: true, default: "pending" },
    fulfillment: { type: String, enum: FULFILLMENT_STATUSES, required: true, default: "pending" },
    items: { type: [OrderItemSchema], required: true },
    subtotal: { type: Number, required: true }, // naira, products only
    // The delivery rate the customer picked, snapshotted like the items. Older orders have none.
    delivery: {
      type: new Schema({ title: { type: String, required: true }, fee: { type: Number, required: true, min: 0 } }, { _id: false }),
      default: null,
    },
    // What Paystack must confirm, in kobo: subtotal plus delivery.
    amountKobo: { type: Number, required: true },
    currency: { type: String, required: true, default: "NGN" },
    customer: {
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true, lowercase: true },
      phone: { type: String, required: true, trim: true },
      address: { type: String, required: true, trim: true },
      note: { type: String, default: "" },
    },
    paidAt: { type: Date, default: null },
    paystackTransactionId: { type: Number, default: null },
    paymentChannel: { type: String, default: null },
  },
  { timestamps: true },
);

OrderSchema.index({ status: 1, createdAt: -1 });
OrderSchema.index({ status: 1, fulfillment: 1, createdAt: -1 });

export type OrderDoc = InferSchemaType<typeof OrderSchema>;

export const Order: Model<OrderDoc> =
  (models.Order as Model<OrderDoc>) || model<OrderDoc>("Order", OrderSchema);
