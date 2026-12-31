import { readFileSync } from 'node:fs'

function formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = Math.floor(totalSeconds % 60)
    const twoDigits = String(seconds).padStart(2, '0')
    return `${minutes}:${twoDigits}`
}

const talk = JSON.parse(readFileSync('sample.json', 'utf8'))
const numberedLines = talk.segments.map((segment, number) => `[${number}] ${segment.text}`).join('\n')

const prompt = `Turn this transcript into 5 short speaking notes, in the order of the talk.
Each note has a heading of at most 6 words, one or two short sentences, and the number of the line where that idea starts.
Only use what the transcript says.

Title: ${talk.title}

${numberedLines}`

const answerShape = {
    type: 'object',
    required: ['notes'],
    properties: {
        notes: {
            type: 'array',
            items: {
                type: 'object',
                required: ['line', 'heading', 'text'],
                properties: {
                    line: { type: 'integer' },
                    heading: { type: 'string' },
                    text: { type: 'string' }
                }
            }
        }
    }
}

const response = await fetch('http://localhost:11434/api/chat', {
    method: 'POST',
    body: JSON.stringify({
        model: 'qwen3.5:4b',
        messages: [{ role: 'user', content: prompt }],
        format: answerShape,
        options: { temperature: 0 },
        think: false,
        keep_alive: 0,
        stream: false
    })
})

const answer = await response.json()
const { notes } = JSON.parse(answer.message.content)

for (const note of notes) {
    const source = talk.segments[note.line]
    console.log(formatTime(source.offset), note.heading)
    console.log('  Note:', note.text)
    console.log('  Talk:', source.text, '\n')
}

const inSeconds = (nanoseconds) => Math.round(nanoseconds / 1_000_000_000)
console.log('Loading the model:', inSeconds(answer.load_duration), 'seconds')
console.log('Reading the talk:', inSeconds(answer.prompt_eval_duration), 'seconds')
console.log('Writing the notes:', inSeconds(answer.eval_duration), 'seconds')