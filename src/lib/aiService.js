const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'

const ANALYZE_PROMPT = `You are a menu copywriter for Indian restaurants. Analyze this food photo and return ONLY valid JSON, no markdown formatting, no code fences:
{
  "name": "dish name",
  "description": "2 sentence appetizing description",
  "spice": "Mild or Medium or Hot",
  "diet": "Veg or Non-veg or Vegan",
  "category": "Starters or Mains or Breads or Desserts or Drinks"
}`

function fileToBase64(imageFile) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : ''
      const [, base64 = ''] = result.split(',')
      resolve(base64)
    }

    reader.onerror = () => {
      reject(new Error('Unable to read the selected image.'))
    }

    reader.readAsDataURL(imageFile)
  })
}

function validateAnalysisResult(result) {
  if (!result || typeof result !== 'object') {
    throw new Error('Invalid AI response.')
  }

  return {
    name: String(result.name || ''),
    description: String(result.description || ''),
    spice: String(result.spice || ''),
    diet: String(result.diet || ''),
    category: String(result.category || ''),
  }
}

function stripMarkdownCodeFences(text) {
  return String(text || '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()
}

function getResponseText(payload) {
  return (
    payload?.candidates?.[0]?.content?.parts
      ?.map((part) => part?.text || '')
      .join('')
      .trim() || ''
  )
}

function normalizeMenuData(menuData) {
  if (Array.isArray(menuData)) {
    return menuData
  }

  if (Array.isArray(menuData?.dishes)) {
    return menuData.dishes
  }

  return []
}

function formatMenuSummary(menuData) {
  const dishes = normalizeMenuData(menuData)

  if (!dishes.length) {
    return 'No dishes are currently available in the menu context.'
  }

  return dishes
    .map((dish, index) => {
      const name = String(dish.name || 'Untitled Dish').trim()
      const description = String(dish.description || 'No description provided.').trim()
      const price = String(dish.price || 'N/A').trim()
      const spice = String(dish.spice || dish.spiceLevel || 'Not specified').trim()
      const diet = String(dish.diet || 'Not specified').trim()
      const category = String(dish.category || 'Not specified').trim()
      const allergens = String(dish.allergens || 'Not specified').trim()

      return `${index + 1}. ${name} | Price: ${price} | Category: ${category} | Diet: ${diet} | Spice: ${spice} | Allergens: ${allergens} | Description: ${description}`
    })
    .join('\n')
}

function formatConversationHistory(messages) {
  const history = Array.isArray(messages) ? messages : []

  return history
    .slice(-10)
    .map((message) => {
      const role = message?.role === 'user' ? 'User' : 'Assistant'
      const content = String(message?.content || '').trim()
      return `${role}: ${content}`
    })
    .join('\n')
}

function localAskAIWaiter(menuData, input) {
  const dishes = normalizeMenuData(menuData)
  const normalizedPrompt = String(input || '').trim().toLowerCase()

  if (!dishes.length) {
    return 'I do not have menu details yet. Please ask the restaurant to add dishes first.'
  }

  const matchedDish = dishes.find((dish) =>
    normalizedPrompt.includes(String(dish.name || '').trim().toLowerCase()),
  )

  if (matchedDish) {
    const spice = matchedDish.spice || matchedDish.spiceLevel || 'Not specified'
    const diet = matchedDish.diet || 'Not specified'
    const allergens = matchedDish.allergens || 'Not specified'
    const description = matchedDish.description || 'Freshly prepared and popular with guests.'

    return `${matchedDish.name} is ${diet}. Spice level: ${spice}. Allergens: ${allergens}. ${description}`
  }

  if (normalizedPrompt.includes('vegan') || normalizedPrompt.includes('veg')) {
    const vegDish = dishes.find((dish) => {
      const diet = String(dish.diet || '').toLowerCase()
      return (diet.includes('veg') || diet.includes('vegan')) && !diet.includes('non')
    })

    if (vegDish) {
      return `A good option is ${vegDish.name}. It is listed as ${vegDish.diet || 'vegetarian'} and should suit someone looking for veg-friendly dishes.`
    }
  }

  if (normalizedPrompt.includes('allergen')) {
    const saferDish = dishes.find((dish) => !String(dish.allergens || '').trim())

    if (saferDish) {
      return `${saferDish.name} does not currently list allergens in the menu data, but please still confirm with the restaurant before ordering.`
    }
  }

  if (normalizedPrompt.includes('bestseller') || normalizedPrompt.includes('best seller') || normalizedPrompt.includes('popular')) {
    const featuredDish = dishes[0]

    if (featuredDish) {
      return `${featuredDish.name} is a strong pick to start with. It is one of the featured dishes on this menu and is often a safe recommendation.`
    }
  }

  return 'I can help with ingredients, spice levels, diet preferences, allergens, and menu recommendations. Ask me about any dish on this menu.'
}

async function analyzeFoodPhoto(imageFile) {
  try {
    if (!(imageFile instanceof File)) {
      throw new Error('Please select a valid image file.')
    }

    const apiKey = import.meta.env.VITE_GEMINI_API_KEY || ''

    if (!apiKey) {
      throw new Error('Gemini API key is not configured.')
    }

    const imageBase64 = await fileToBase64(imageFile)
    const response = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: ANALYZE_PROMPT },
              {
                inline_data: {
                  mime_type: 'image/jpeg',
                  data: imageBase64,
                },
              },
            ],
          },
        ],
      }),
    })

    if (!response.ok) {
      throw new Error('Gemini request failed.')
    }

    const payload = await response.json()
    const responseText = stripMarkdownCodeFences(getResponseText(payload))

    if (!responseText) {
      throw new Error('Gemini returned an empty response.')
    }

    const parsedResult = JSON.parse(responseText)
    return validateAnalysisResult(parsedResult)
  } catch {
    throw new Error('Unable to analyze the food photo right now. Please try again.')
  }
}

async function askAIWaiter(menuData, messages, input) {
  const prompt = String(input || '').trim()

  if (!prompt) {
    return 'Please ask a question about the menu.'
  }

  const apiKey = import.meta.env.VITE_GEMINI_API_KEY || ''

  if (!apiKey) {
    return localAskAIWaiter(menuData, prompt)
  }

  const systemPrompt = `You are an AI waiter for a restaurant menu app.
Answer only using the provided menu data and recent conversation.
Keep answers concise, helpful, and customer-friendly.
If information is missing, say so clearly and avoid inventing facts.

Restaurant menu:
${formatMenuSummary(menuData)}

Recent conversation:
${formatConversationHistory(messages) || 'No previous conversation.'}

Latest user question:
${prompt}`

  try {
    const response = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: systemPrompt }],
          },
        ],
      }),
    })

    if (!response.ok) {
      return localAskAIWaiter(menuData, prompt)
    }

    const payload = await response.json()
    const responseText = stripMarkdownCodeFences(getResponseText(payload))

    if (!responseText) {
      return localAskAIWaiter(menuData, prompt)
    }

    return responseText
  } catch {
    return localAskAIWaiter(menuData, prompt)
  }
}

export { analyzeFoodPhoto, askAIWaiter }
