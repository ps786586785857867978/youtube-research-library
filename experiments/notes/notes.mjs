import { readFileSync } from 'node:fs'

const talk = JSON.parse(readFileSync('sample.json', 'utf8'))
const transcript = talk.segments.map((segment) => segment.text).join('\n')

const prompt = `Turn this transcript into 5 short speaking notes, in the order of the talk.
Each note has a heading of at most 6 words and one or two short sentences.
Only use what the transcript says.

Title: ${talk.title}

${transcript}`

const response = await fetch('http://localhost:11434/api/chat', {
  method: 'POST',
  body: JSON.stringify({
    model: 'qwen3.5:4b',
    messages: [{ role: 'user', content: prompt }],
    think: false,
    keep_alive: 0,
    stream: false
  })
})

const answer = await response.json()
console.log(answer.message.content)