import { readFileSync } from 'node:fs'

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = Math.floor(totalSeconds % 60)
  const twoDigits = String(seconds).padStart(2, '0')
  return `${minutes}:${twoDigits}`
}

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

async function askForNotes(numberedLines, keepAlive) {
  const prompt = `Turn this part of a transcript into 2 or 3 short speaking notes, in the order of the talk.
Each note has a heading of at most 6 words, one or two short sentences, and the number of the line where that idea starts.
Only use what the transcript says.

Title: ${talk.title}

${numberedLines}`

  const response = await fetch('http://localhost:11434/api/chat', {
    method: 'POST',
    body: JSON.stringify({
      model: 'qwen3.5:4b',
      messages: [{ role: 'user', content: prompt }],
      format: answerShape,
      options: { temperature: 0 },
      think: false,
      keep_alive: keepAlive,
      stream: false
    })
  })
  return response.json()
}

const talk = JSON.parse(readFileSync('sample.json', 'utf8'))
const allLines = talk.segments.map((segment, number) => `[${number}] ${segment.text}`)
const linesPerPart = 8
const totalParts = Math.ceil(allLines.length / linesPerPart)

for (let part = 1; part <= totalParts; part++) {
  const end = part * linesPerPart
  const lines = allLines.slice(end - linesPerPart, end)
  const keepAlive = part === totalParts ? 0 : '2m'
  const answer = await askForNotes(lines.join('\n'), keepAlive)
  const { notes } = JSON.parse(answer.message.content)

  console.log(`--- Part ${part} of ${totalParts}, ${Math.round(answer.total_duration / 1_000_000_000)} seconds\n`)
  for (const note of notes) {
    const source = talk.segments[note.line]
    console.log(formatTime(source.offset), note.heading)
    console.log('  Note:', note.text)
    console.log('  Talk:', source.text, '\n')
  }
}