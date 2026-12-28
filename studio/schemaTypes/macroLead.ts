import { defineField, defineType } from "sanity";

export default defineType({
  name: "macroLead",
  title: "Macro Calculator Leads",
  type: "document",
  fields: [
    defineField({
      name: "fullName",
      title: "Full Name",
      type: "string",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "email",
      title: "Email Address",
      type: "string",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "whatsapp",
      title: "WhatsApp Number",
      type: "string",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "privacyConsent",
      title: "Privacy Consent Given",
      type: "boolean",
      initialValue: true,
    }),
    defineField({
      name: "consentTimestamp",
      title: "Consent & Submitted At (ISO)",
      type: "datetime",
    }),
    defineField({
      name: "goal",
      title: "Goal",
      type: "string",
    }),
    defineField({
      name: "targetCalories",
      title: "Target Calories (kcal)",
      type: "number",
    }),
    defineField({
      name: "proteinGrams",
      title: "Protein (g)",
      type: "number",
    }),
    defineField({
      name: "carbsGrams",
      title: "Carbohydrates (g)",
      type: "number",
    }),
    defineField({
      name: "fatGrams",
      title: "Fat (g)",
      type: "number",
    }),
    defineField({
      name: "tdee",
      title: "Estimated Maintenance TDEE (kcal)",
      type: "number",
    }),
    defineField({
      name: "inputsSummary",
      title: "Body & Activity Inputs",
      type: "string",
    }),
  ],
  preview: {
    select: {
      title: "fullName",
      email: "email",
      calories: "targetCalories",
      goal: "goal",
    },
    prepare({ title, email, calories, goal }) {
      return {
        title: title || email,
        subtitle: `${calories ? `${calories} kcal` : ""} · ${goal || ""} · ${email || ""}`,
      };
    },
  },
});
