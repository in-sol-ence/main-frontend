// Landing page copy. After editing, run `npm run build`.

// Primary call to action, used in the header, hero and question panels.
// Swap href for the waitlist URL when there is one.
export const cta = {
  label: 'Get early access',
  href: 'mailto:sol.mahajan@utexas.edu?subject=Skatebored%20early%20access',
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
  caption: 'Illustrative example',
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
  contactEmail: 'sol.mahajan@utexas.edu',
}
