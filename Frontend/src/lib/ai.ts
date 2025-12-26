type SuggestionInput = {
    materialName: string
    quantity: number
    unit: string
    priority: string
    notes?: string
}

const OPENAI_ENDPOINT = 'https://api.openai.com/v1/chat/completions'

export async function suggestMaterialNotes(input: SuggestionInput) {
    const apiKey = import.meta.env.VITE_OPENAI_API_KEY
    if (!apiKey) {
        return heuristicSuggestion(input)
    }

    const response = await fetch(OPENAI_ENDPOINT, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
                {
                    role: 'system',
                    content:
                        'You are a procurement assistant helping construction teams add context to material requests.',
                },
                {
                    role: 'user',
                    content: `Material: ${input.materialName}\nQuantity: ${input.quantity} ${input.unit}\nPriority: ${input.priority}\nExisting notes: ${input.notes ?? 'None'}\nWrite a concise engineering justification (<=80 words).`,
                },
            ],
            temperature: 0.2,
            max_tokens: 120,
        }),
    })

    if (!response.ok) {
        throw new Error('AI service unavailable. Falling back to heuristics.')
    }

    const payload = await response.json()
    const aiMessage = payload.choices?.[0]?.message?.content?.trim()
    if (!aiMessage) {
        return heuristicSuggestion(input)
    }
    return aiMessage
}

function heuristicSuggestion(input: SuggestionInput) {
    const urgency = input.priority === 'urgent'
    const baseline = `${input.quantity} ${input.unit} of ${input.materialName} required.`
    const reason = urgency
        ? 'Critical path task will slip without immediate dispatch.'
        : 'Needed to keep scheduled workstreams on track.'
    return `${baseline} ${reason}`
}
