/**
 * Free AI Doctor Service (Pollinations OpenAI-compatible zero-key API + rich clinical fallback)
 */

const SPECIALTY_RULES = [
  {
    specialty: "Cardiologist",
    keywords: ["chest", "heart", "palpitation", "bp", "blood pressure", "hypertension", "breathless", "ecg", "cholesterol"],
  },
  {
    specialty: "Dermatologist",
    keywords: ["skin", "rash", "acne", "itch", "allergy", "eczema", "hair", "pimple", "hives", "fungal"],
  },
  {
    specialty: "General Physician",
    keywords: ["fever", "cough", "cold", "viral", "headache", "migraine", "throat", "stomach", "fatigue", "flu", "body ache", "nausea"],
  },
];

export function inferTargetSpecialty(issue = "") {
  const lower = String(issue || "").toLowerCase();
  for (const rule of SPECIALTY_RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      return rule.specialty;
    }
  }
  return "General Physician";
}

function buildFallbackMedicalReply(message = "", mode = "chat") {
  const lower = String(message || "").toLowerCase();
  const targetSpecialty = inferTargetSpecialty(lower);

  if (mode === "report" || lower.includes("report") || lower.includes("lab") || lower.includes("cbc") || lower.includes("cholesterol")) {
    return {
      intro: "Here is a structured clinical summary of the health/lab report details shared:",
      bullets: [
        "Baseline blood counts and routine parameters appear stable unless flagged high/low.",
        "Elevated lipid or cholesterol markers benefit from reduced saturated fats and 30 min daily walking.",
        "Always correlate lab trends with symptoms and previous test reports during follow-up.",
      ],
      triage: "Routine Follow-up / Tele-consult",
      routeTo: targetSpecialty,
      recommendedSpecialty: targetSpecialty,
      closing: "Book a quick Chat or Video consultation on VitaBridge to review your exact report values with a specialist.",
      source: "clinical-fallback",
    };
  }

  if (lower.includes("chest") || lower.includes("breath") || lower.includes("palpitation") || lower.includes("severe")) {
    return {
      intro: "Your symptoms suggest a cardiovascular or respiratory concern that needs prompt medical evaluation:",
      bullets: [
        "Stop any physical exertion immediately and sit upright in a calm position.",
        "Monitor blood pressure, resting heart rate, and oxygen saturation (SpO₂) if a monitor is nearby.",
        "Do not ignore chest pressure, radiating arm/jaw pain, sweating, or sudden shortness of breath.",
      ],
      triage: "Urgent in-person visit",
      routeTo: "Cardiologist / Emergency Care",
      recommendedSpecialty: "Cardiologist",
      closing: "Please book an urgent physical consultation with a Cardiologist or visit the nearest emergency center right away.",
      source: "clinical-fallback",
    };
  }

  if (lower.includes("skin") || lower.includes("rash") || lower.includes("itch") || lower.includes("acne") || lower.includes("allergy")) {
    return {
      intro: "These skin symptoms are commonly linked to allergic contact dermatitis, fungal irritation, or inflammation:",
      bullets: [
        "Keep the affected area clean, dry, and avoid harsh scented soaps or scratching.",
        "Avoid self-applying strong steroid creams without a dermatologist's diagnosis.",
        "Note any new foods, cosmetics, or medications started in the past 48 hours.",
      ],
      triage: "Tele-consult or Clinic Visit",
      routeTo: "Dermatologist",
      recommendedSpecialty: "Dermatologist",
      closing: "A Dermatologist can inspect clear photos on Video/Chat or examine in-clinic for targeted treatment.",
      source: "clinical-fallback",
    };
  }

  if (lower.includes("headache") || lower.includes("migraine") || lower.includes("dizzy")) {
    return {
      intro: "Recurring headaches or migraine-like discomfort often stem from dehydration, tension, sleep disruption, or eye strain:",
      bullets: [
        "Hydrate steadily with water/electrolytes and rest in a quiet, dimly lit room.",
        "Reduce screen glare and check if skipped meals or stress preceded the headache.",
        "Seek prompt medical care if accompanied by blurred vision, neck stiffness, or sudden severe onset.",
      ],
      triage: "Tele-consult",
      routeTo: "General Physician",
      recommendedSpecialty: "General Physician",
      closing: "Consider a Video or Chat consultation with a General Physician if episodes persist beyond 48 hours.",
      source: "clinical-fallback",
    };
  }

  if (lower.includes("stomach") || lower.includes("acidity") || lower.includes("abdom") || lower.includes("nausea") || lower.includes("vomit") || lower.includes("diarrhea")) {
    return {
      intro: "Digestive discomfort or gastric irritation is typically managed with hydration and light nutrition while monitoring warning signs:",
      bullets: [
        "Take small sips of oral rehydration solution (ORS) or clear fluids frequently.",
        "Stick to bland, easily digestible foods and avoid spicy, oily, or caffeinated items.",
        "Consult promptly if you notice persistent vomiting, high fever, or sharp localized abdominal pain.",
      ],
      triage: "Self-care / Tele-consult",
      routeTo: "General Physician",
      recommendedSpecialty: "General Physician",
      closing: "If symptoms continue past 2 days or prevent keeping fluids down, schedule a doctor consultation.",
      source: "clinical-fallback",
    };
  }

  return {
    intro: `Based on your concern ("${String(message).slice(0, 70)}"), here is initial clinical guidance:`,
    bullets: [
      "Rest adequately, stay well hydrated, and track temperature or symptom progression over 24–48 hours.",
      "Avoid unprescribed antibiotics; note any existing allergies or regular medications before consulting.",
      "Watch for red flags such as high persistent fever (>102°F), breathlessness, or severe pain.",
    ],
    triage: "Self-care / Tele-consult",
    routeTo: targetSpecialty,
    recommendedSpecialty: targetSpecialty,
    closing: `We recommend consulting a ${targetSpecialty} via Chat, Video, or Physical visit if symptoms persist.`,
    source: "clinical-fallback",
  };
}

export async function generateFreeAiDoctorReply({ message = "", mode = "chat", reportText = "" }) {
  const combinedPrompt = reportText
    ? `${message}\n\nReport / Lab Data:\n${String(reportText).slice(0, 2000)}`
    : message;

  const targetSpecialty = inferTargetSpecialty(combinedPrompt);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);

    const systemPrompt = [
      "You are VitaBridge AI Doctor Assistant, a helpful, empathetic medical triage assistant.",
      "Respond ONLY with valid raw JSON (no markdown fences) matching this exact schema:",
      '{"intro":"1 sentence clinical overview","bullets":["3 concise actionable recommendations"],"triage":"Self-care | Tele-consult | Urgent in-person visit","recommendedSpecialty":"General Physician | Cardiologist | Dermatologist","closing":"1 sentence next-step advice with red-flag reminder"}',
      "Never prescribe Schedule X or controlled substances. Keep advice safe and clear.",
    ].join(" ");

    const res = await fetch("https://text.pollinations.ai/openai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "openai",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Mode: ${mode}. Patient input: ${combinedPrompt}` },
        ],
        temperature: 0.4,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      const rawContent = data?.choices?.[0]?.message?.content || "";
      const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed?.intro && Array.isArray(parsed?.bullets) && parsed.bullets.length > 0) {
          return {
            intro: String(parsed.intro),
            bullets: parsed.bullets.slice(0, 4).map((b) => String(b)),
            triage: String(parsed.triage || "Tele-consult"),
            routeTo: String(parsed.recommendedSpecialty || targetSpecialty),
            recommendedSpecialty: String(parsed.recommendedSpecialty || targetSpecialty),
            closing: String(
              parsed.closing ||
                "Consult a qualified VitaBridge doctor if symptoms worsen or persist."
            ),
            source: "free-ai-api",
          };
        }
      }
    }
  } catch {
    // Fall back safely to structured clinical engine below
  }

  return buildFallbackMedicalReply(combinedPrompt, mode);
}

/**
 * Score & rank doctors based on health issue match, qualifications, experience, and patient reviews.
 */
export function scoreDoctorForIssue(doc, targetSpecialty, reviews = []) {
  let score = 0;
  const reasons = [];

  const docSpec = String(doc.specialty || "").toLowerCase();
  const targetLower = String(targetSpecialty || "").toLowerCase();
  if (docSpec === targetLower || docSpec.includes(targetLower) || targetLower.includes(docSpec)) {
    score += 45;
    reasons.push(`Specialist in ${doc.specialty}`);
  } else if (docSpec.includes("general")) {
    score += 20;
    reasons.push("Primary care evaluation");
  }

  // Qualification richness & experience
  const qualStr = String(doc.qualifications || "").toUpperCase();
  let qualScore = 10;
  if (qualStr.includes("MD") || qualStr.includes("MS") || qualStr.includes("DM")) qualScore += 8;
  if (qualStr.includes("MBBS")) qualScore += 4;
  const expNum = parseInt(String(doc.experienceYears || "5"), 10) || 5;
  qualScore += Math.min(8, Math.floor(expNum / 2));
  score += Math.min(25, qualScore);
  reasons.push(`${doc.qualifications || "MBBS, MD"} · ${doc.experienceYears || "5+ Years"}`);

  // Rating & patient reviews
  const rating = Number(doc.rating || 4.6);
  const reviewCount = reviews.length;
  const ratingScore = Math.round((rating / 5) * 24) + Math.min(6, reviewCount * 2);
  score += ratingScore;
  reasons.push(
    reviewCount > 0
      ? `${rating.toFixed(1)}★ (${reviewCount} patient review${reviewCount > 1 ? "s" : ""})`
      : `${rating.toFixed(1)}★ (${doc.reviewsLabel || "Verified"})`
  );

  return {
    matchScore: Math.min(99, score),
    matchReasons: reasons,
  };
}
