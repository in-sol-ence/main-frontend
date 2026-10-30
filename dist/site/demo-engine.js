export const vectorQuestions = [
  {prompt:'A vector moves 3 units right and 2 units up. Which components describe it?', choices:['(3, 2)','(2, 3)','(-3, 2)','I’m not sure'], correct:0},
  {prompt:'Which vector moves 2 units left and 1 unit up?', choices:['(2, 1)','(-2, 1)','(-2, -1)','I’m not sure'], correct:1},
  {prompt:'Add the vectors (3, 2) and (-1, 1).', choices:['(2, 3)','(4, 3)','(2, 1)','I’m not sure'], correct:0},
  {prompt:'A vector has components (3, 4). What is its length?', choices:['5','7','25','I’m not sure'], correct:0}
];
export function vectorRoute(answers) {
  if (answers[0] !== 0 || answers[1] !== 1) return 'components';
  if (answers[2] !== 0) return 'addition';
  if (answers[3] !== 0) return 'magnitude';
  return 'extension';
}
export function searchTopic(query) {
  const q = query.trim().toLowerCase();
  if (/\bvector(s)?\b/.test(q)) return 'vectors';
  if (/\bbloom('?s|’s)?\b|\b(two|2)[ -]?sigma\b/.test(q)) return 'bloom';
  return null;
}
export const lessons = {
  components:{title:'Start with the direction.', text:'The first number describes horizontal movement: right is positive, left is negative. The second describes vertical movement: up is positive, down is negative. So 3 units right and 2 units up becomes (3, 2).', reason:'Let’s revisit the direction first. It makes adding vectors much easier to follow.', chapters:['Reading components','Direction and sign'], check:{prompt:'Which components describe 4 units left and 2 units down?',choices:['(-4, -2)','(4, -2)','(-2, -4)','I’m not sure'],correct:0}, explanation:'Left makes the first component negative; down makes the second negative. The result is (-4, -2).', next:'Try adding components next.', retry:'Read each axis separately: left is negative horizontal, down is negative vertical.'},
  addition:{title:'Add one direction at a time.',text:'You can read components. Now add each direction separately: (3, 2) + (-1, 1). Horizontally, 3 + (-1) = 2. Vertically, 2 + 1 = 3. The result is (2, 3).',reason:'You’ve got the directions. This explanation takes a closer look at adding positive and negative components.',chapters:['Direction and sign','Adding components'],check:{prompt:'Add (2, -1) and (-3, 4).',choices:['(-1, 3)','(5, 3)','(-1, -5)','I’m not sure'],correct:0},explanation:'Add the horizontal components: 2 + (-3) = -1. Then the vertical components: -1 + 4 = 3. The result is (-1, 3).',next:'Try vector magnitude next.',retry:'Split the problem into two sums: 2 − 3 and −1 + 4. A negative sign belongs to its component.'},
  magnitude:{title:'Find the triangle inside the vector.',text:'The components (3, 4) form the perpendicular sides of a right triangle. The vector is the diagonal. Its length is √(3² + 4²) = √25 = 5. Add the squares, then take the square root.',reason:'The directions and addition look good. Let’s look at how a vector’s components form a right triangle.',chapters:['Length as a right triangle'],check:{prompt:'What is the length of a vector with components (6, 8)?',choices:['10','14','100','I’m not sure'],correct:0},explanation:'The length is √(6² + 8²) = √100 = 10. The components are perpendicular sides; the length is the diagonal.',next:'Try a displacement application next.',retry:'The components form a right triangle: square each side, add 36 + 64, then take the square root.'},
  extension:{title:'Put the pieces together.',text:'Imagine a journey made up of several steps. We can describe each step as a vector. Add east and west movements for the horizontal total, and north and south movements for the vertical total.',reason:'You answered all four questions correctly, so this example brings the ideas together. There’s plenty more to explore after this short lesson.',chapters:['A displacement application'],check:{prompt:'You travel 4 units east, then 3 north, then 1 west. What is your final displacement?',choices:['(3, 3)','(5, 3)','(4, 2)','I’m not sure'],correct:0},explanation:'East is positive horizontal and west is negative horizontal: 4 − 1 = 3. North is positive vertical: 3. The displacement is (3, 3).',next:'Try a new vector application.',retry:'Separate the axes: 4 east minus 1 west gives the horizontal total. The northward movement gives the vertical total.'}
};

export const bloomSteps = [
  {title:'Compare the achievement.',text:'Bloom compared achievement under conventional teaching and tutoring. The finding describes a difference in scores under the conditions studied.',math:'The comparison is achievement, not speed.'},
  {title:'Put the gap into standard deviations.',text:'Imagine a reference group averaging 60, with a standard deviation of 10, and another group averaging 80. The gap is 20: two lots of 10.',math:'(80 − 60) ÷ 10 = 2 standard deviations'},
  {title:'Keep the finding in perspective.',text:'A difference of two standard deviations does not mean twice as fast, twice as intelligent, or a guarantee for every learner. Bloom’s challenge was to find practical ways to approach the support of tutoring in group teaching.',math:'Two sigma = a difference in achievement.'}
];
export const spreadSteps = [
  {title:'The same average can hide a difference.',text:'Two groups can share an average while their scores are spread out differently. A narrow curve means scores are clustered; a wider one means more variation.',math:'Same average. Different spread.'},
  {title:'Use a common unit for the gap.',text:'A standard deviation measures spread around the average. Expressing a gap in those units lets us describe it relative to the variation in the reference group.',math:'Gap in standard deviations = difference ÷ reference spread'}
];
export const lessonClips = {
  bloom:{id:'hJP5GqnTrNo',start:72.4,end:99.5,title:'The idea behind two sigma.',sourceTitle:'How AI Could Save (Not Destroy) Education',creator:'Sal Khan · TED',watchFor:'Listen for what “sigma” means, then follow the two curves as he explains the difference in achievement.',takeaway:'Sigma is the symbol for standard deviation. Two sigma describes a gap of two standard deviations; it does not describe learning speed.',prompt:'In “two sigma”, what does sigma stand for?',choices:['Standard deviation','Learning speed','Percentage correct','I’m not sure'],correct:0},
  vectors:{id:'hJkKADcQWj0',start:78.8,end:94.8,title:'Two movements. One vector.',sourceTitle:'Introduction to vector components',creator:'Sal Khan · Khan Academy',watchFor:'Watch how a horizontal change and a vertical change tell us where the arrow ends, relative to where it starts.',takeaway:'The change in x and change in y are the vector’s components. Together, they tell you how to get from its tail to its tip.',prompt:'Which pair lets you reconstruct the vector?',choices:['Change in x and change in y','Its starting position alone','Its length alone','I’m not sure'],correct:0}
};
export function lessonClipUrl(clip){
  return `https://www.youtube-nocookie.com/embed/${clip.id}?start=${Math.floor(clip.start)}&end=${Math.ceil(clip.end)}&autoplay=0&enablejsapi=1&controls=1&cc_load_policy=1&cc_lang_pref=en&playsinline=1&rel=0`;
}
export const workedSteps = {
  components:[
    {title:'Read the horizontal movement.',text:'Start at the origin. Three units to the right gives a positive horizontal component.',math:'Horizontal = +3'},
    {title:'Now read the vertical movement.',text:'Move two units up. Up is positive, so the vertical component is +2. Keep the two directions separate.',math:'Vertical = +2'},
    {title:'Put the pair in order.',text:'Write horizontal first and vertical second. A single arrow can describe both movements at once.',math:'Vector = (3, 2)'}
  ],
  addition:[
    {title:'Start with the first vector.',text:'The first movement is (3, 2): three right, two up. Place its tail at the origin.',math:'a = (3, 2)'},
    {title:'Put the next movement at its tip.',text:'The second vector is (−1, 1). From the first tip, move one left and one up. You haven’t changed that vector, only where you draw it.',math:'b = (−1, 1)'},
    {title:'Connect the start to the finish.',text:'Add each direction separately. Three right minus one left gives two right. Two up plus one up gives three up.',math:'a + b = (3 − 1, 2 + 1) = (2, 3)'}
  ],
  magnitude:[
    {title:'Find the horizontal side.',text:'A vector with components (3, 4) moves three units horizontally. That is one side of a right triangle.',math:'Horizontal side = 3'},
    {title:'Add the perpendicular side.',text:'Its vertical component is four. Horizontal and vertical meet at a right angle; the vector joins the starting and finishing points.',math:'Vertical side = 4'},
    {title:'Use the right triangle.',text:'The vector is the diagonal. Square the two perpendicular sides, add them, then take the square root.',math:'Length = √(3² + 4²) = √25 = 5'}
  ],
  extension:[
    {title:'Record the first part of the journey.',text:'Move four units east. East contributes positively to the horizontal total.',math:'First movement = (4, 0)'},
    {title:'Keep track of both directions.',text:'Next, move three north, then one west. West subtracts from the horizontal total; north adds to the vertical total.',math:'Next movements = (0, 3) and (−1, 0)'},
    {title:'Compare the finish with the start.',text:'Displacement connects where you began to where you ended. It depends on the net movement, not the total distance along the route.',math:'Displacement = (4 − 1, 3) = (3, 3)'}
  ]
};
export const practiceQuestions = {
  bloom:{prompt:'Two groups average 50 and 65. With a reference standard deviation of 5, how large is the gap?',choices:['3 standard deviations','15 standard deviations','Three times faster','I’m not sure'],correct:0,hint:'First find the gap between the averages, then divide by the reference standard deviation.',explanation:'The gap is 65 − 50 = 15. Dividing by 5 gives 3 standard deviations. These are hypothetical scores; this says nothing about learning speed.'},
  components:{prompt:'Which movement does (−2, 3) describe?',choices:['2 left, 3 up','2 right, 3 up','3 left, 2 up','I’m not sure'],correct:0,hint:'The first number is horizontal. A negative first number points left.',explanation:'The first component, −2, means two left. The second, +3, means three up. Horizontal comes first.'},
  addition:{prompt:'Practice: add (1, 2) and (2, −1).',choices:['(3, 1)','(3, 3)','(−1, 1)','I’m not sure'],correct:0,hint:'Keep the axes separate. The vertical sum includes a negative number.',explanation:'Horizontal: 1 + 2 = 3. Vertical: 2 + (−1) = 1. The result is (3, 1).'},
  magnitude:{prompt:'What is the length of a vector with components (5, 12)?',choices:['13','17','169','I’m not sure'],correct:0,hint:'Use the right triangle: square both components, add the squares, then take the square root.',explanation:'√(5² + 12²) = √(25 + 144) = √169 = 13. The sum of the components is not the diagonal length.'},
  extension:{prompt:'You move 2 west, 4 north, then 3 east. What is your displacement?',choices:['(1, 4)','(5, 4)','(−1, 4)','I’m not sure'],correct:0,hint:'East is positive and west is negative. Combine the horizontal movements before adding the vertical one.',explanation:'Horizontal: −2 + 3 = 1. Vertical: 4. Your displacement is (1, 4), even though the route was longer.'}
};
