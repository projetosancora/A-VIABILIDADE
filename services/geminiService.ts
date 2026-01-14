import { GoogleGenAI, Type } from "@google/genai";
import { AreaData, FeasibilityAnalysis } from "../types";

export async function analyzeUrbanLaws(location: string, cityName: string) {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Como um especialista em urbanismo brasileiro sênior, realize uma análise técnica exaustiva para a localização: "${location}" (Cidade: ${cityName}). 
  
  Sua tarefa é identificar a legislação específica (Estadual e Municipal) e os parâmetros do Plano Diretor e da Lei de Zoneamento do local exato.
  
  PARA CADA PARÂMETRO abaixo, você deve obrigatoriamente fornecer a referência legal exata (Ex: Lei Municipal 1.234/2021, Art. 45, §1º, Tabela III).

  Extraia os seguintes dados técnicos:
  1. Zoneamento específico (Sigla e Nome da Zona, ex: ZM, ZEU, ZPI).
  2. Macrozoneamento (Zona de Adensamento, Preservação, etc.).
  3. Coeficiente de Aproveitamento (Básico, Mínimo e Máximo).
  4. Taxa de Ocupação Máxima (%) e Área Permeável mínima (%).
  5. Recuos obrigatórios: Frontal, Lateral e de Fundo (m).
  6. Gabarito de Altura máximo.
  7. Usos Permitidos e CNAEs representativos.

  Retorne um JSON estrito seguindo o esquema definido.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview', 
      contents: prompt,
      config: {
        systemInstruction: "Você é um consultor urbanístico sênior especializado em legislação brasileira. Sua resposta deve ser puramente técnica, baseada em leis vigentes e formatada em JSON estrito.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            fullReport: { type: Type.STRING },
            zoning: { type: Type.STRING },
            caMax: { type: Type.NUMBER },
            occupancyRate: { type: Type.NUMBER },
            permeableArea: { type: Type.NUMBER },
            heightLimit: { type: Type.NUMBER },
            caBasic: { type: Type.NUMBER }
          },
          required: ["fullReport", "zoning", "caMax", "occupancyRate", "permeableArea", "heightLimit"]
        }
      }
    });
    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error("Gemini Urban Law Analysis Error:", error);
    return null;
  }
}

export async function geocodeToUTM(address: string) {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Converta o endereço "${address}" em coordenadas UTM aproximadas para o Brasil. 
  Retorne os dados de Easting (X), Northing (Y), Zona UTM e Hemisfério (Norte ou Sul). 
  Retorne também Latitude e Longitude aproximadas em formato JSON estrito.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            utmE: { type: Type.NUMBER, description: "UTM Easting" },
            utmN: { type: Type.NUMBER, description: "UTM Northing" },
            utmZone: { type: Type.NUMBER, description: "UTM Zone" },
            utmHemisphere: { type: Type.STRING, description: "Hemisfério (Norte ou Sul)" },
            lat: { type: Type.NUMBER },
            lng: { type: Type.NUMBER }
          },
          required: ["utmE", "utmN", "utmZone", "utmHemisphere", "lat", "lng"]
        }
      }
    });
    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error("Geocoding to UTM Error:", error);
    return null;
  }
}

/**
 * Converte coordenadas UTM em um endereço ou localização aproximada usando Gemini.
 */
export async function reverseGeocodeUTM(easting: number, northing: number, zone: number, hemisphere: 'Norte' | 'Sul') {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Converta as seguintes coordenadas UTM brasileiras em um endereço ou localização aproximada (Bairro, Cidade, Estado):
  Easting: ${easting}, Northing: ${northing}, Zona: ${zone}, Hemisfério: ${hemisphere}.
  Retorne apenas o endereço formatado em JSON estrito no campo "address".`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            address: { type: Type.STRING, description: "Endereço aproximado da localização UTM" }
          },
          required: ["address"]
        }
      }
    });
    const result = JSON.parse(response.text || '{}');
    return result.address;
  } catch (error) {
    console.error("Reverse Geocoding UTM Error:", error);
    return null;
  }
}

export async function generateExecutiveSummary(analysis: FeasibilityAnalysis, area: AreaData) {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Gere um sumário executivo profissional para um empreendimento imobiliário comercial/logístico.
  Dados da Área: Localização ${area.location}, Perímetro ${area.sizeM2}m², Valor Total R$${area.totalValue}, Valor/m² R$${area.pricePerM2}.
  Tipo de Uso: ${area.usageType}. Transação: ${area.transaction}.
  Dados de Viabilidade: ABL (Área Bruta Locável) ${analysis.commercialData.abl}m², Custo Total Global de Implantação R$${analysis.results.totalGlobalCost}.
  Destaque os pontos positivos da localização, eficiência do platô e o potencial de ROI (Retorno sobre Investimento). 
  Seja persuasivo e técnico para um comitê de investimentos.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    return "Sumário executivo indisponível no momento.";
  }
}