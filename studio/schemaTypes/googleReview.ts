import { defineField, defineType } from "sanity";

export default defineType({
  name: "googleReview",
  title: "Google Review",
  type: "document",
  fields: [
    defineField({
      name: "author",
      title: "Reviewer Name",
      type: "string",
      description: "Exact name shown on the client's Google review.",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "rating",
      title: "Star Rating",
      type: "number",
      initialValue: 5,
      validation: (Rule) => Rule.required().min(1).max(5).integer(),
    }),
    defineField({
      name: "timeDescription",
      title: "Date / Relative Time",
      type: "string",
      description: "e.g., '2 months ago' or 'December 2026'",
      initialValue: "Verified on Google",
    }),
    defineField({
      name: "text",
      title: "Review Text",
      type: "text",
      rows: 5,
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "avatarUrl",
      title: "Google Avatar URL",
      type: "url",
      description: "Auto-filled from Google Places API when archived automatically.",
    }),
    defineField({
      name: "avatar",
      title: "Custom Avatar Image (Optional)",
      type: "image",
      description: "Optional uploaded photo if Google Avatar URL is not provided.",
      options: {
        hotspot: true,
      },
    }),
    defineField({
      name: "order",
      title: "Display Order",
      type: "number",
      description: "Lower numbers appear first (e.g., 1, 2, 3). Leave empty to sort newest first.",
    }),
  ],
  preview: {
    select: {
      title: "author",
      rating: "rating",
      subtitle: "text",
      media: "avatar",
    },
    prepare({ title, rating, subtitle, media }) {
      const stars = rating ? `${rating}★` : "5★";
      return {
        title: `${title || "Google Reviewer"} (${stars})`,
        subtitle: subtitle || "",
        media,
      };
    },
  },
});
