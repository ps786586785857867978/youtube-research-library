import { fetchTranscript, FsCache } from 'youtube-transcript-plus'

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = Math.floor(totalSeconds % 60)
  const twoDigits = String(seconds).padStart(2, '0')
  return `${minutes}:${twoDigits}`
}

const thirtyDays = 30 * 24 * 60 * 60 * 1000
const savedCopies = new FsCache('local-data', thirtyDays)

const link = process.argv[2]
const { videoDetails, segments } = await fetchTranscript(link, { lang: 'en', videoDetails: true, cache: savedCopies })

console.log(videoDetails.title, 'by', videoDetails.author)
console.log(segments.length, 'segments')

for (const segment of segments.slice(0, 20)) {
  console.log(formatTime(segment.offset), segment.text)
}