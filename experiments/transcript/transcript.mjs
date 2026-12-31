import { fetchTranscript } from 'youtube-transcript-plus'

const link = process.argv[2]
const { videoDetails, segments } = await fetchTranscript(link, { lang: 'en', videoDetails: true })

console.log(videoDetails.title, 'by', videoDetails.author)
console.log(segments.length, 'segments')

for (const segment of segments.slice(0, 20)) {
  console.log(segment.offset, segment.text)
}