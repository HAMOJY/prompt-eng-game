import { GoogleGenAI, Type } from "@google/genai";
import { EvaluationResult, Level } from "../types/game";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function generateDynamicTask(level: Level, challengeIndex: number): Promise<string> {
  const systemInstruction = `
    أنت مصمم تحديات هندسة أوامر (Prompt Engineering) محترف.
    مهمتك هي توليد مهمة محددة وصعبة للمستخدم بناءً على موضوع المستوى.
    
    موضوع المستوى: ${level.title}
    المهارة المستهدفة: ${level.lesson}
    الصعوبة: ${level.difficulty}
    رقم التحدي الحالي في هذا المستوى: ${challengeIndex + 1} من 5.
    
    يجب أن تكون المهمة واقعية، معقدة، وتتطلب مهارة عالية في هندسة الأوامر.
    اجعل التحدي ${challengeIndex + 1} مختلفاً عن التحديات السابقة في نفس المستوى.
    أرجع المهمة فقط بنص مباشر باللغة العربية.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: "ولد لي مهمة جديدة لهذا المستوى.",
      config: { systemInstruction }
    });
    return response.text?.trim() || level.taskDescription;
  } catch (error) {
    console.error("Task generation error:", error);
    return level.taskDescription;
  }
}

export async function evaluatePrompt(userPrompt: string, level: Level, dynamicTask: string): Promise<EvaluationResult> {
  const systemInstruction = `
    أنت خبير صارم جداً في هندسة الأوامر (Prompt Engineering) وحكم في لعبة "سيد الأوامر".
    مهمتك هي تقييم أمر المستخدم بناءً على المهمة المحددة.
    
    المهمة المطلوبة: ${dynamicTask}
    المهارة المستهدفة في هذا المستوى: ${level.lesson}
    
    معايير التقييم الصارمة:
    1. الوضوح والدقة (Clarity & Precision).
    2. السياق الكافي (Context).
    3. استخدام الشخصية المناسبة (Persona) إذا لزم الأمر.
    4. الالتزام بالقيود (Constraints).
    5. كفاءة المخرج (Output Quality).
    
    الدرجات:
    - 90-100 (3 نجوم): أمر مثالي، احترافي، وشامل.
    - 80-89 (نجمتان): أمر جيد جداً ولكن يمكن تحسينه قليلاً.
    - 60-79 (نجمة واحدة): أمر مقبول ولكنه يفتقر للاحترافية (فشل في اللعبة).
    - أقل من 60 (0 نجوم): أمر ضعيف جداً (فشل في اللعبة).
    
    يجب أن تكون الدرجة تعكس الاحترافية الحقيقية. لا تكن متساهلاً.
    قدم ملاحظات نقدية و 3 تحسينات متقدمة باللغة العربية.
    أرجع النتيجة بتنسيق JSON.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `أمر المستخدم للتقييم: "${userPrompt}"`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.NUMBER },
            feedback: { type: Type.STRING },
            improvements: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            stars: { type: Type.NUMBER }
          },
          required: ["score", "feedback", "improvements", "stars"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    return {
      score: result.score || 0,
      feedback: result.feedback || "لم يتم التقييم.",
      improvements: result.improvements || [],
      stars: result.stars || 0
    };
  } catch (error) {
    console.error("Evaluation error:", error);
    return {
      score: 0,
      feedback: "خطأ في الاتصال بمحرك الذكاء الاصطناعي.",
      improvements: ["تحقق من اتصالك بالإنترنت", "حاول مرة أخرى لاحقاً"],
      stars: 0
    };
  }
}
