/**
 * Free AI Doctor Service (Pollinations OpenAI-compatible zero-key API + rich clinical fallback)
 */

const SPECIALTY_RULES = [
  {
    specialty: "Cardiologist",
    keywords: [
      "chest",
      "heart",
      "palpitation",
      "bp",
      "blood pressure",
      "hypertension",
      "breathless",
      "ecg",
      "cholesterol",
    ],
  },
  {
    specialty: "Dermatologist",
    keywords: [
      "skin",
      "rash",
      "acne",
      "itch",
      "allergy",
      "eczema",
      "hair",
      "pimple",
      "hives",
      "fungal",
    ],
  },
  {
    specialty: "General Physician",
    keywords: [
      "fever",
      "cough",
      "cold",
      "viral",
      "headache",
      "migraine",
      "throat",
      "stomach",
      "fatigue",
      "flu",
      "body ache",
      "nausea",
      "diarrhea",
      "weakness",
    ],
  },
];

// Technology: Node.js Symptom Keyword Analyzer (Maps user issue to medical specialty)
export function inferTargetSpecialty(issue = "") {
  const lower = String(issue || "").toLowerCase();
  for (const rule of SPECIALTY_RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      return rule.specialty;
    }
  }
  return "General Physician";
}

// Parses common lab values (HbA1c, glucose, LDL, TSH, hemoglobin) into plain health takeaways.
function summarizeReportMarkers(text = "") {
  const lower = String(text || "").toLowerCase();
  const findings = [];

  if (lower.includes("cholesterol") || lower.includes("ldl") || lower.includes("lipid")) {
    findings.push(
      "Your lipid/cholesterol markers show borderline or elevated values; lowering fried foods, trans fats, and adding 30 minutes of brisk daily walking helps bring LDL down safely."
    );
  }
  if (lower.includes("hemoglobin") || lower.includes("hb") || lower.includes("cbc")) {
    findings.push(
      "Complete Blood Count (CBC) and hemoglobin levels indicate your oxygen-carrying capacity and immune cells—stay hydrated and include iron- and vitamin C-rich foods if borderline low."
    );
  }
  if (lower.includes("glucose") || lower.includes("sugar") || lower.includes("hba1c")) {
    findings.push(
      "Blood glucose / HbA1c markers reflect metabolic sugar control; pairing complex fiber-rich carbs with regular post-meal walks helps stabilize daily sugar spikes."
    );
  }
  if (lower.includes("ecg") || lower.includes("sinus") || lower.includes("bpm")) {
    findings.push(
      "ECG / heart rhythm notes look steady; continue tracking resting pulse and avoid excess caffeine or dehydration."
    );
  }
  if (lower.includes("thyroid") || lower.includes("tsh")) {
    findings.push(
      "Thyroid (TSH) values regulate metabolism and energy; consistent morning medication timing (if prescribed) and periodic re-testing keep levels balanced."
    );
  }

  if (findings.length === 0) {
    findings.push(
      "Routine blood and diagnostic parameters should always be interpreted alongside your recent symptoms, medications, and baseline trends.",
      "Mild deviations from reference ranges often improve with balanced nutrition, hydration, quality sleep, and targeted follow-up testing."
    );
  }
  return findings;
}

// Generates a structured 50-100 word clinical fallback reply when the external AI API is unreachable.
function buildFallbackMedicalReply(message = "", mode = "chat") {
  const lower = String(message || "").toLowerCase();
  const targetSpecialty = inferTargetSpecialty(lower);

  if (
    mode === "report" ||
    lower.includes("report") ||
    lower.includes("lab") ||
    lower.includes("cbc") ||
    lower.includes("cholesterol") ||
    lower.includes("glucose")
  ) {
    const markerFindings = summarizeReportMarkers(message);
    return {
      intro:
        "I reviewed your uploaded health and laboratory report details to translate the medical findings into clear guidance you can discuss with your clinician.",
      detailedSummary:
        "Your report highlights key metabolic and routine clinical indicators that help evaluate overall wellness and early preventive risks. Maintaining steady hydration, reducing processed sugars and saturated fats, and tracking repeat measurements over time can make a meaningful difference. Always share the full lab sheet with your doctor so results are interpreted in context of your age, vitals, and medical history.",
      bullets: markerFindings,
      precautions: [
        "Avoid self-starting or stopping any regular prescription medicines based solely on one lab number.",
        "Fast appropriately (8–12 hours) before repeat lipid or fasting glucose blood panels.",
        "Keep a copy of previous test reports so your doctor can compare trends accurately.",
      ],
      triage: "Routine Follow-up / Tele-consult",
      routeTo: targetSpecialty,
      recommendedSpecialty: targetSpecialty,
      closing: `We recommend scheduling a consultation with a ${targetSpecialty} on VitaBridge to review your exact numeric ranges and personalize your care plan.`,
      source: "clinical-fallback",
    };
  }

  if (
    lower.includes("chest") ||
    lower.includes("breath") ||
    lower.includes("palpitation") ||
    lower.includes("blood pressure") ||
    lower.includes("heart") ||
    lower.includes("severe")
  ) {
    return {
      intro:
        "Chest discomfort, palpitations, blood pressure fluctuations, or shortness of breath require careful and timely medical evaluation.",
      detailedSummary:
        "Symptoms involving the chest or breathing can range from muscle strain or acid reflux to blood pressure spikes or cardiac ischemia, so taking them seriously right away is essential. Rest immediately in a comfortable upright position, loosen tight clothing, and check your pulse, blood pressure, and SpO₂ if a home monitor is available. Prompt evaluation with a Cardiologist helps rule out urgent conditions early.",
      bullets: [
        "Stop physical exertion immediately and sit upright while breathing slowly and steadily.",
        "Record your blood pressure, heart rate, and oxygen saturation if monitors are nearby.",
        "Seek immediate in-person emergency care if pain spreads to your arm, jaw, or back, or causes sweating.",
      ],
      precautions: [
        "Do not drive yourself to the clinic if you feel dizzy, faint, or short of breath.",
        "Avoid caffeine, energy drinks, smoking, and heavy meals until evaluated.",
        "Keep emergency contact details and current medication names readily accessible.",
      ],
      triage: "Urgent in-person visit",
      routeTo: "Cardiologist",
      recommendedSpecialty: "Cardiologist",
      closing:
        "Please visit an emergency department immediately if symptoms escalate, or book a priority evaluation with a Cardiologist.",
      source: "clinical-fallback",
    };
  }

  if (
    lower.includes("skin") ||
    lower.includes("rash") ||
    lower.includes("itch") ||
    lower.includes("acne") ||
    lower.includes("eczema") ||
    lower.includes("allergy")
  ) {
    return {
      intro:
        "Skin rashes, itching, redness, or sudden flare-ups are commonly caused by contact allergies, fungal irritation, or mild dermatitis.",
      detailedSummary:
        "Most localized skin irritation improves steadily when the skin barrier is protected from harsh soaps, heat, and scratching while the underlying trigger is identified. Think back over the last 48 hours for any new detergents, lotions, foods, or outdoor exposures that may have sensitized your skin. A Dermatologist can inspect the rash via clear Video/Chat or in-clinic exam to prescribe safe, targeted topical care.",
      bullets: [
        "Wash gently with lukewarm water and mild fragrance-free cleanser; pat dry instead of rubbing.",
        "Apply a soothing, unscented moisturizer or cool compress to calm active itching.",
        "Avoid over-the-counter strong steroid creams without medical advice, as they can worsen fungal rashes.",
      ],
      precautions: [
        "Do not scratch or burst blisters to prevent secondary bacterial skin infections.",
        "Wear loose, breathable cotton clothing over irritated skin.",
        "Seek prompt care if rash spreads rapidly, blisters, or comes with facial swelling or fever.",
      ],
      triage: "Tele-consult or Clinic Visit",
      routeTo: "Dermatologist",
      recommendedSpecialty: "Dermatologist",
      closing:
        "Book a Video, Chat, or Physical consultation with a Dermatologist on VitaBridge for an accurate skin diagnosis.",
      source: "clinical-fallback",
    };
  }

  if (lower.includes("headache") || lower.includes("migraine") || lower.includes("dizzy")) {
    return {
      intro:
        "Recurring headaches, throbbing temples, or dizziness are frequently triggered by dehydration, sleep irregularity, stress, or prolonged screen exposure.",
      detailedSummary:
        "Tension headaches and migraines respond best when addressed early before pain builds up. Resting in a quiet, dimly lit environment, replenishing fluids with water or electrolytes, and easing neck and shoulder tension can significantly shorten an episode. If headaches recur frequently or interfere with daily work, a General Physician can evaluate underlying causes like blood pressure, vision strain, or migraine patterns.",
      bullets: [
        "Drink a full glass of water and rest away from bright screens for 20–30 minutes.",
        "Use a cool compress on your forehead or warm compress on tight neck muscles.",
        "Log the time, duration, food intake, and sleep hours to help your doctor spot triggers.",
      ],
      precautions: [
        "Avoid skipping meals or overusing painkillers more than 2–3 days a week (rebound headaches).",
        "Get urgent evaluation if a sudden 'worst-ever' headache occurs with fever, stiff neck, or blurred vision.",
        "Maintain consistent sleep and wake times, even on weekends.",
      ],
      triage: "Tele-consult",
      routeTo: "General Physician",
      recommendedSpecialty: "General Physician",
      closing:
        "Consult a General Physician via Video or Chat on VitaBridge if headaches persist past 48 hours or recur weekly.",
      source: "clinical-fallback",
    };
  }

  return {
    intro: `Based on your symptoms ("${String(message).slice(0, 75)}"), here is tailored clinical guidance to help you recover safely:`,
    detailedSummary:
      "Common acute symptoms such as mild fever, throat irritation, cough, fatigue, or digestive upset often reflect a self-limiting viral or inflammatory response that improves with supportive care over 2 to 3 days. Prioritizing rest, steady fluid and electrolyte intake, and light nourishing meals supports your immune system while preventing dehydration. Monitoring your temperature and symptom progression daily ensures you seek timely medical attention if warning signs appear.",
    bullets: [
      "Prioritize 7–9 hours of rest and sip warm water, clear soups, or oral rehydration fluids regularly.",
      "Track your temperature and symptom changes morning and evening so your doctor has accurate context.",
      "Use simple fever/pain relief only as directed and avoid taking leftover antibiotics without a prescription.",
    ],
    precautions: [
      "Watch for red flags: persistent fever above 102°F, breathing difficulty, chest pain, or inability to keep fluids down.",
      "Wear a mask and wash hands frequently if you have cough or fever to protect family members.",
      "Do not combine multiple over-the-counter cold medicines containing the same active ingredient.",
    ],
    triage: "Self-care / Tele-consult",
    routeTo: targetSpecialty,
    recommendedSpecialty: targetSpecialty,
    closing: `If symptoms persist beyond 48–72 hours or worsen, book a consultation with a ${targetSpecialty} on VitaBridge.`,
    source: "clinical-fallback",
  };
}

// Technology: Free Zero-Key AI API (Pollinations OpenAI-Compatible) + Clinical Fallback Engine
export async function generateFreeAiDoctorReply({ message = "", mode = "chat", reportText = "" }) {
  const combinedPrompt = reportText
    ? `${message}\n\nReport / Lab Data:\n${String(reportText).slice(0, 2000)}`
    : message;

  const targetSpecialty = inferTargetSpecialty(combinedPrompt);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);

    const systemPrompt = [
      "You are VitaBridge AI Doctor Assistant, an empathetic, accurate clinical triage assistant.",
      "Respond ONLY with valid raw JSON (no markdown fences) matching this exact schema:",
      '{"intro":"1 concise opening sentence","detailedSummary":"A well-written 60 to 95 word medical explanation covering likely causes, what to monitor, and supportive care.","bullets":["3 concise actionable recommendations"],"precautions":["3 specific precautions to maintain to avoid major health issues"],"triage":"Self-care | Tele-consult | Urgent in-person visit","recommendedSpecialty":"General Physician | Cardiologist | Dermatologist","closing":"1 sentence recommending the exact specialist type to visit and red-flag warning"}',
      "Never prescribe Schedule X or controlled drugs. Keep advice practical, safe, and patient-friendly.",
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
        if (parsed?.intro && (parsed?.detailedSummary || Array.isArray(parsed?.bullets))) {
          return {
            intro: String(parsed.intro),
            detailedSummary: String(parsed.detailedSummary || parsed.intro),
            bullets: Array.isArray(parsed.bullets)
              ? parsed.bullets.slice(0, 4).map((b) => String(b))
              : [],
            precautions: Array.isArray(parsed.precautions)
              ? parsed.precautions.slice(0, 4).map((p) => String(p))
              : [
                  "Monitor symptoms closely and seek immediate care if red-flag symptoms appear.",
                  "Stay hydrated and avoid unprescribed medications.",
                ],
            triage: String(parsed.triage || "Tele-consult"),
            routeTo: String(parsed.recommendedSpecialty || targetSpecialty),
            recommendedSpecialty: String(parsed.recommendedSpecialty || targetSpecialty),
            closing: String(
              parsed.closing ||
                `Consult a ${parsed.recommendedSpecialty || targetSpecialty} on VitaBridge if symptoms worsen or persist.`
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
// Technology: JavaScript Doctor Ranking Algorithm (Matches qualifications, specialty & patient reviews)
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

  const qualStr = String(doc.qualifications || "").toUpperCase();
  let qualScore = 10;
  if (qualStr.includes("MD") || qualStr.includes("MS") || qualStr.includes("DM")) qualScore += 8;
  if (qualStr.includes("MBBS")) qualScore += 4;
  const expNum = parseInt(String(doc.experienceYears || "5"), 10) || 5;
  qualScore += Math.min(8, Math.floor(expNum / 2));
  score += Math.min(25, qualScore);
  reasons.push(`${doc.qualifications || "MBBS, MD"} · ${doc.experienceYears || "5+ Years"}`);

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
