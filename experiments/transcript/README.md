# Experiment: getting a transcript from YouTube

## Question

Can my Mac get a transcript with times from a YouTube video, for free?

## What I tried


| Video                                            | Captions made by       | Result                                    |
| ------------------------------------------------ | ---------------------- | ----------------------------------------- |
| Inside the Mind of a Master Procrastinator (TED) | a person               | 315 segments, clean text                  |
| A Song That Actually Uses Locrian                | YouTube, automatically | 206 segments, but "Locrian" became "loan" |
| The TED talk again, later                        | -                      | YouTube refused: too many requests        |

## What I learned

### 'TooManyRequests' ERROR

Seven requests isn't a lot,  only YouTube knows the real limit. It counts everything from the internet connection, including other people on the same Wi-Fi. YouTube stopped answering and gave the error `TooManyRequests`. Initially, I had overlooked that each run sends three small requests, which are:

1. **The video page.** The package opens the same page you'd see in a browser and finds a key in it. YouTube's own site uses that key to talk to YouTube's servers, and the package needs it for the next request.
2. **The video's details.** With that key, it asks YouTube about this video. The answer includes the title, the channel, and a list of available captions with a link to each one. That's where the script gets "Inside the Mind of a Master Procrastinator" and "TED".
3. **The captions themselves.** It opens the link for the English captions and gets the text with a start time for each piece. Those become your `segments`

The script had only run twice before that, once for the TED talk and once for the Locrian video, YouTube refused the third run. My third run was refused at request 1- YouTube wouldn't even send the video page, so the other two never happened. That's why the total was about seven: three, three and one. This is an unofficial route. The package copies how YouTube's own apps ask for captions, so it can stop working whenever YouTube changes something.


### Automatic captions vs Written by person

The difference comes from how they're made. Captions, written by person tend to have a better accuracy as it's judged with the consideration of tonality, pauses, context. Automatic captions are software guessing words from sounds. That works for common words, but "Locrian" is rare, so it picked something that sounded similar.

This matters as AI makes its notes from these words it registers from transcript. If the transcript says "loan mode", notes could venture to a whole different context and teach complete nonsense. That's why a good transctipt review is vital. If the word is not as common- inaccurate transcript- AI picks bad transcript- AI makes nonsensical notes.


|              | By a person                  | Automatic                   |
| ------------ | ---------------------------- | --------------------------- |
| Punctuation  | Capitals, commas, full stops | None                        |
| Line breaks  | At the end of a phrase       | In the middle of a sentence |
| Words        | No mistakes                  | "Locrian" became "loan"     |
| Other sounds | Noted, like "(Laughter)"     | None in the printed part    |


### Package and API

My script never talks to YouTube itself. It calls `fetchTranscript(link)`, then the package turns that into the three requests. The package on my pc sends requests, the API on YouTube's side answers them.

`npm install` puts the package in `node_modules`, and `import` makes its function available in my file, which I have done befure numerous time, but just want to note down for repetition. The downside is that if YouTube changes something, my script breaks until they update the package. My notes and saved transcript are copies on my pc, so they stay the same even when Youtube changes somthing. Saved copies also last only 30 days, because of `thirtyDays` in the script. After that, it asks YouTube again. `const thirtyDays = 30 * 24 * 60 * 60 * 1000` If YouTube changes how programs have to ask for captions, the package no longer knows how to ask, so my script gets an error. Anything I have already saved still works.


### What a transcript looks like inside`segments` is a list, and each item is one caption:

`{ text: 'So in college,', offset: 12.645, duration: ..., lang: 'en' }`

`offset` - the start time in seconds. `duration` - how long the caption lasts. The TED talk has 315 of these. `slice(0, 20)` takes the first 20, and the `for` loop prints them one by one.`offset` matters the most because a YouTube link can include a time. [This link](https://www.youtube.com/watch?v=arj7oStGLkU&t=12s) ends in `&t=12s`, so it opens the talk right there. That's how a note can jump to its source.


### *How a function works

Writing a function doesn't run it. It runs when you call it by name, like `formatTime(segment.offset)`. YouTube gives each start time in seconds, such as 65, so my script uses `formatTime` to turn it into a time people can read, such as 1:05. The value in the brackets goes in as `totalSeconds`, the lines run from top to bottom, and `return` sends the result back.


|             | 12.645 goes in | 65 goes in |
| ----------- | -------------- | ---------- |
| `minutes`   | 0              | 1          |
| `seconds`   | 12             | 5          |
| `twoDigits` | 12             | 05         |
| Comes back  | 0:12           | 1:05       |

The loop calls it once per caption, so the same four lines handle all of them.


### Saving each transcript

The first version forgot everything when it finished, so every run asked YouTube again. Now the package looks in `local-data` first. If there's a saved copy, it reads that and sends no requests. If not, it asks YouTube and saves the answer. This is called **caching**. Although, it is not fully tested yet, as Youtube refused before anything could be saved.


## Solution and summary



| Problem                                 | Attempted            | Where it stands                                                                               |
| --------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------- |
| Youtube refused                         | Save each transcript | Makes it less likely, but doesn't solve it. Yet to be tested                                  |
| Raw seconds are hard to read            | `formatTime`         | Written, but haven't seen it work on real captions, because both runs since then were refused |
| Automatic captions get rare words wrong | Nothing yet          | The plan is to give the AI the video's title and let people edit the transcript               |
