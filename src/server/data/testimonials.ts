import "server-only";
import { connectDB } from "@/server/db";
import { Testimonial } from "@/server/models/Testimonial";
import { toTestimonial } from "@/server/mappers";
import type { PublicTestimonial } from "@/lib/types";

export async function getPublishedTestimonials(): Promise<{ testimonials: PublicTestimonial[] }> {
  try {
    await connectDB();
    const rows = await Testimonial.find({ isPublished: true }).sort({ sortOrder: 1 }).lean();
    return { testimonials: rows.map(toTestimonial) };
  } catch (error) {
    console.error("[getPublishedTestimonials]", (error as Error).message);
    return { testimonials: [] };
  }
}
