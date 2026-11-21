import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const EMAIL_STATUS_VALUES = ["sent", "failed"] as const;

const EmailLogSchema = new Schema(
  {
    toEmail: { type: String, required: true },
    template: { type: String, required: true },
    subject: { type: String, required: true },
    status: { type: String, enum: EMAIL_STATUS_VALUES, required: true, default: "sent" },
    providerId: { type: String, default: null },
    error: { type: String, default: null },
    metadata: { type: Schema.Types.Mixed, default: null },
    legacyId: { type: String, default: null, index: { unique: true, sparse: true } },
  },
  { timestamps: true },
);

export type EmailLogDoc = InferSchemaType<typeof EmailLogSchema>;

export const EmailLog: Model<EmailLogDoc> =
  (models.EmailLog as Model<EmailLogDoc>) || model<EmailLogDoc>("EmailLog", EmailLogSchema);
