// Prohibited Schedule X & NDPS Act, 1985 substances excluded from teleconsultation prescribing in India
export const SCHEDULE_X_AND_NDPS_DRUGS = [
  "alprazolam",
  "diazepam",
  "lorazepam",
  "clonazepam",
  "nitrazepam",
  "chlordiazepoxide",
  "midazolam",
  "zolpidem",
  "zopiclone",
  "zaleplon",
  "phenobarbital",
  "pentobarbital",
  "secobarbital",
  "amobarbital",
  "morphine",
  "codeine",
  "fentanyl",
  "tramadol",
  "oxycodone",
  "hydrocodone",
  "hydromorphone",
  "pethidine",
  "meperidine",
  "methadone",
  "buprenorphine",
  "tapentadol",
  "pentazocine",
  "ketamine",
  "amphetamine",
  "dextroamphetamine",
  "methylphenidate",
  "methamphetamine",
  "modafinil",
  "cocaine",
  "cannabis",
  "tetrahydrocannabinol",
  "thc",
  "ephedrine",
  "pseudoephedrine",
  "diphenoxylate",
  "secnidazole-ndps",
  "flunitrazepam",
  "triazolam",
  "oxazepam",
  "temazepam",
  "meprobamate",
  "glutethimide",
];

// Checks medicine names against restricted Schedule X / NDPS substances to prevent online prescribing.
export function findBlockedScheduleXDrug(medicineName = "") {
  const lower = String(medicineName || "").trim().toLowerCase();
  if (!lower) return null;
  return (
    SCHEDULE_X_AND_NDPS_DRUGS.find((drug) => {
      const escaped = drug.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(lower);
    }) || null
  );
}
