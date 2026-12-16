// Landing page copy. After editing, run `npm run build`.

// The waitlist popup. Every "Get early access" button opens it; the footer's Contact link opens the contact
// variant. Submissions go to /api/waitlist (api/waitlist.js), which emails the team. No address is ever on the page.
export const waitlist = {
  cta: 'Get early access',
  joinedCta: 'You’re on the list',
  title: 'Get early access',
  intro: 'We’re opening Skatebored to a small group of students first. Leave your email and we’ll write when there’s a place for you.',
  contactTitle: 'Get in touch',
  contactIntro: 'Questions, ideas, or want to help us test? Send a note and we’ll reply by email.',
  labels: {name: 'Name', email: 'Email', studying: 'What are you studying?', note: 'Anything else?'},
  optional: 'optional',
  placeholders: {name: 'Your name', email: 'you@school.edu', studying: 'Linear algebra, organic chemistry…', note: 'A class you’re stuck on, a question, an idea'},
  submit: 'Join the waitlist',
  contactSubmit: 'Send message',
  submitting: 'Sending…',
  successTitle: 'You’re on the list.',
  success: 'We’ll be in touch.',
  contactSuccessTitle: 'Message sent.',
  contactSuccess: 'We’ll reply to you by email.',
  done: 'Done',
  invalidEmail: 'Enter an email address like name@school.edu.',
  networkError: 'We couldn’t reach the waitlist. Check your connection and try again.',
  close: 'Close',
}

// What the server (api/waitlist.js) answers when a submission can't go through. Shown in the popup.
export const waitlistErrors = {
  method: 'Method not allowed.',
  origin: 'This request has to come from the Skatebored site.',
  tooLarge: 'That message is too long. Please shorten it and try again.',
  badJson: 'Invalid request.',
  email: 'Enter an email address like name@school.edu.',
  tooLong: 'The {field} field is too long.',
  unavailable: 'The waitlist isn’t available right now. Please try again later.',
  failed: 'Something went wrong on our side. Please try again in a minute.',
}

// The scroll-driven route through a linear algebra course (#curriculum).
// The concepts and percentages in the scene are an illustrative example.
export const journey = {
  headline: 'The route through what you know.',
  lede: 'A course is a map of connected ideas. Skatebored estimates where you stand on it, then walks you forward.',
  beats: [
    { say: 'Skatebored estimates what you know.', note: 'Knowledge tracing reads your practice answers and keeps an estimate of what you understand.' },
    { say: 'Then picks what comes next.', note: 'The next concept is the one you are ready for, with a video or a question to get there.' },
    { say: 'Each answer updates the map.', note: 'The estimate moves as you learn, so the route bends around what you already have.' },
    { say: 'Until the whole course is yours.', note: '' },
  ],
  course: 'Linear algebra',
}

// The strip under the hero that closes the first screen.
export const learningStrip = {
  label: 'What we look for in good teaching',
  criteria: ['Engagement.', 'Learning potential.', 'Time efficiency.'],
  resultLabel: 'The result',
  result: 'Better learning.',
}

export const problemCards = [
  {
    title: 'Embedding resources.',
    headline: ['Different resources, connected by what they teach.'],
    body: 'We’re building a shared representation of videos, notes, and questions, connecting them through the concepts they teach and the knowledge they require.',
    tags: ['Concepts', 'Connections'],
  },
  {
    title: 'Fitting a model to you.',
    headline: ['A knowledge tracing model that learns as you do.'],
    body: 'We’re developing a student model that uses your answers and interactions to estimate what you know and where you need support, updating as you learn.',
    tags: ['Current knowledge', 'Learning progress', 'Knowledge gaps'],
  },
  {
    title: 'Optimizing.',
    headline: ['Reinforcement learning that picks what comes next.'],
    body: 'We’re building a system that uses your student model to choose and sequence resources toward your goals, improving its choices through feedback on your progress.',
    tags: ['Resource selection', 'Adaptive paths', 'Learner feedback'],
  },
]

export const landing = {
  // Typed one after another, looping forever.
  // Wrap any text in [square brackets] to show it in red.
  phrases: [
    '[skatebored]',
    'an [adaptive] learning platform',
    'skatebored',
    'Learning that [adapts] to you',
    'skatebored',
    'Mathematics made [personal]',
    'skatebored',
    'Mapping mathematics in an [embedding space]',
    'skatebored',
    'Understanding [what you know]',
    'skatebored',
    'Finding a path through [mathematics]',
    'skatebored',
    '[Reinforcement learning] for education',
    'skatebored',
    '[See] how it works',
  ],
  demoButton: 'Demo',
  contactButton: 'Contact us',
  contactHref: 'site/#contact',
}

// Product vignettes beside the four question panels (#institutions). Illustrative content from a linear algebra
// course; `alt` is what a screen reader hears for each vignette.
export const questionVisuals = {
  chatgpt: {
    alt: 'A chat answer gives one general explanation of vector projections. Beside it, Skatebored shows three resources for the same concept, a video, a worked example and practice questions, each checked for engagement, learning potential and time efficiency, with the video picked for you.',
    chatLabel: 'A chat answer',
    question: 'Explain vector projections',
    answer: 'The projection of a onto b is the part of a that points along b. You find it with the dot product: proj_b a = (a·b / |b|²) b. It is used in physics, graphics and least squares.',
    setLabel: 'Skatebored',
    concept: 'Vector projections',
    criteria: ['Engagement', 'Learning potential', 'Time efficiency'],
    picked: 'Picked for you',
    resources: [
      {kind: 'Video', title: 'Projections, drawn step by step', meta: '9 min'},
      {kind: 'Worked example', title: 'The shadow of a vector on a line', meta: '4 min read'},
      {kind: 'Practice', title: 'Project (3, 4) onto (1, 0)', meta: '3 questions'},
    ],
  },
  study: {
    alt: 'A study week with short sessions on Monday, Wednesday and Thursday. The next session, on Friday, reviews projections because two of three projection questions were missed, with a worked example and two practice questions queued.',
    week: 'This week',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    sessions: [
      {day: 0, label: 'Vectors', minutes: '12 min'},
      {day: 2, label: 'Dot product', minutes: '15 min'},
      {day: 3, label: 'Projections', minutes: '10 min'},
    ],
    nextDay: 4,
    nextLabel: 'Next session · Friday · 15 min',
    nextTitle: 'Review projections',
    why: 'You missed 2 of 3 projection questions on Thursday.',
    queue: [
      {kind: 'Worked example', title: 'The shadow of a vector on a line'},
      {kind: 'Practice', title: 'Two projection questions'},
    ],
    then: 'Then: orthogonal vectors',
  },
  method: {
    alt: 'One resource, a video called Dot products, visually, is scored on engagement, learning potential and time efficiency. The bars combine into one score, with a short reason it was chosen.',
    label: 'Scoring a resource',
    kind: 'Video',
    title: 'Dot products, visually',
    meta: '11 min · Linear algebra',
    criteria: [
      {name: 'Engagement', level: 0.84},
      {name: 'Learning potential', level: 0.78},
      {name: 'Time efficiency', level: 0.66},
    ],
    combinedLabel: 'Combined',
    combined: '78',
    why: 'Shows the picture before the formula, and is short enough to watch twice.',
  },
  course: {
    alt: 'A linear algebra course as a list of modules with a mastery ring for each: vectors mastered, dot product in progress, then projections, matrices and linear maps. The current module shows its three picked resources.',
    course: 'Linear algebra',
    modules: [
      {name: 'Vectors', state: 'Mastered', level: 1},
      {name: 'Dot product', state: 'In progress', level: 0.6, current: true},
      {name: 'Projections', state: 'Up next', level: 0.15},
      {name: 'Matrices', state: 'Later', level: 0},
      {name: 'Linear maps', state: 'Later', level: 0},
    ],
    picks: [
      {kind: 'Video', title: 'Dot products, visually', meta: '11 min'},
      {kind: 'Worked example', title: 'Angle between two vectors', meta: '5 min read'},
      {kind: 'Practice', title: 'Is it perpendicular?', meta: '4 questions'},
    ],
  },
}
