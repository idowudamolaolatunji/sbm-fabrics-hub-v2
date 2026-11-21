"use server";

import { z } from "zod";
import { Testimonial } from "@/server/models/Testimonial";
import { toTestimonial } from "@/server/mappers";
import * as data from "@/server/data/testimonials";
import { adminAction, idInput, objectIdSchema, revalidateSite } from "@/server/admin-action";

export async function getPublishedTestimonials() {
  return data.getPublishedTestimonials();
}

export async function getAdminTestimonials() {
  return adminAction(async () => {
    const rows = await Testimonial.find({}).sort({ sortOrder: 1 }).lean();
    return { testimonials: rows.map(toTestimonial) };
  }, "Could not load testimonials");
}

const testimonialInput = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  role: z.string().trim().max(100).optional().default(""),
  quote: z.string().trim().min(1, "Quote is required").max(600),
  rating: z.number().int().min(1).max(5).optional().default(5),
  isPublished: z.boolean().optional().default(true),
});

export async function createTestimonial(input: unknown) {
  return adminAction(async () => {
    const values = testimonialInput.parse(input);
    const maxRow = await Testimonial.findOne({}).sort({ sortOrder: -1 }).select("sortOrder").lean();
    await Testimonial.create({
      name: values.name,
      role: values.role ?? "",
      quote: values.quote,
      rating: values.rating,
      isPublished: values.isPublished,
      sortOrder: (maxRow?.sortOrder ?? 0) + 1,
    });
    revalidateSite();
    return undefined;
  }, "Could not save review");
}

export async function updateTestimonial(input: unknown) {
  return adminAction(async () => {
    const values = testimonialInput.extend({ id: objectIdSchema }).parse(input);
    await Testimonial.updateOne(
      { _id: values.id },
      {
        $set: {
          name: values.name,
          role: values.role ?? "",
          quote: values.quote,
          rating: values.rating,
          isPublished: values.isPublished,
        },
      },
    );
    revalidateSite();
    return undefined;
  }, "Could not save review");
}

export async function deleteTestimonial(input: unknown) {
  return adminAction(async () => {
    const { id } = idInput.parse(input);
    await Testimonial.deleteOne({ _id: id });
    revalidateSite();
    return undefined;
  }, "Could not delete");
}
