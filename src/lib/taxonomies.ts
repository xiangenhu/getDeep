export interface TaxonomyValue {
  id: string;
  label: string;
  gloss: string;
  prompt_fragment: string;
}

export interface TaxonomyCluster {
  id: string;
  label: string;
  values: TaxonomyValue[];
}

export interface ClusteredAxis {
  axis: string;
  default: string;
  clusters: TaxonomyCluster[];
}

export interface AudienceFacet {
  id: string;
  label: string;
  values: TaxonomyValue[];
}

export interface AudienceAxis {
  axis: string;
  default: Record<string, string | null>;
  facets: AudienceFacet[];
}

export const TONE: ClusteredAxis = {
  axis: "tone",
  default: "reflective",
  clusters: [
    {
      id: "contemplative", label: "Contemplative",
      values: [
        {id:"meditative",label:"Meditative",gloss:"Patient attention without grasping.",prompt_fragment:"Write in a meditative voice: slow, attentive, observing each detail without rushing toward interpretation. Use restraint and breath in the rhythm."},
        {id:"reflective",label:"Reflective",gloss:"Thinking-aloud, careful, self-aware.",prompt_fragment:"Write reflectively: as if thinking aloud, returning to the image and turning it over. Use measured cadence and gentle qualification."},
        {id:"reverent",label:"Reverent",gloss:"Bowed, dignified, oriented to something greater.",prompt_fragment:"Write reverently: with humility before what the image holds. Treat the subject as worthy of slow regard."},
        {id:"devotional",label:"Devotional",gloss:"Addressed inwardly or upward; the language of practice.",prompt_fragment:"Write devotionally: in the register of inward practice or address. The voice should sound like one returning, again, to what matters."},
        {id:"mystical",label:"Mystical",gloss:"Reaching toward what exceeds expression.",prompt_fragment:"Write mystically: gesture toward what cannot be fully said. Use paradox and luminous imagery sparingly, never decoratively."},
        {id:"numinous",label:"Numinous",gloss:"The hush of the sacred, without doctrinal commitment.",prompt_fragment:"Write with a numinous tone: the hush of presence at the edge of the visible. Restrained awe rather than enthusiasm."}
      ]
    },
    {
      id: "poetic", label: "Poetic",
      values: [
        {id:"lyrical",label:"Lyrical",gloss:"Musical, image-led, first-person feeling.",prompt_fragment:"Write lyrically: in compressed, musical language. Image before argument. Trust the sound of the sentence."},
        {id:"aphoristic",label:"Aphoristic",gloss:"Balanced, lapidary, complete in one breath.",prompt_fragment:"Write aphoristically: each sentence balanced and self-contained, as if it could be carved on a stone. No throat-clearing."},
        {id:"prophetic",label:"Prophetic",gloss:"Public address, urgency, vision turned outward.",prompt_fragment:"Write prophetically: with the cadence of address and warning. The voice speaks past the image to the moment in which it is seen."},
        {id:"oracular",label:"Oracular",gloss:"Cryptic, two-edged, demanding interpretation.",prompt_fragment:"Write oracularly: in compressed riddling that opens more than it closes. Leave the reader something to carry and turn."},
        {id:"elegiac",label:"Elegiac",gloss:"Grieving in form, dignified, looking back.",prompt_fragment:"Write elegiacally: in mourning's cadence. Acknowledge loss without performing it. The line should walk slowly."}
      ]
    },
    {
      id: "warm", label: "Warm",
      values: [
        {id:"tender",label:"Tender",gloss:"Close, soft-handed, protective of feeling.",prompt_fragment:"Write tenderly: with the soft hand of someone speaking to a person they care for. No saccharine excess; tenderness is precise, not vague."},
        {id:"consoling",label:"Consoling",gloss:"Companion to grief or pain; presence over solution.",prompt_fragment:"Write consolingly: sit beside the reader rather than fix them. Acknowledge what hurts before suggesting any horizon beyond it."},
        {id:"encouraging",label:"Encouraging",gloss:"Quietly fortifying, without cheerleading.",prompt_fragment:"Write encouragingly: name a quiet strength the reader may not have noticed. Avoid hype; the voice is steady, not loud."},
        {id:"grateful",label:"Grateful",gloss:"Naming what was given, without sentimentality.",prompt_fragment:"Write in a tone of gratitude: name specifically what is given by the image or moment. Particulars, not platitudes."},
        {id:"celebratory",label:"Celebratory",gloss:"Joy raised aloud, communal, occasion-marking.",prompt_fragment:"Write celebratorily: with the energy of marking an occasion. Joy is named outright but kept honest by specificity."}
      ]
    },
    {
      id: "cool", label: "Cool",
      values: [
        {id:"stoic",label:"Stoic",gloss:"Composed acceptance; what can and cannot be governed.",prompt_fragment:"Write in a stoic register: composed, accepting, with attention to what lies within and beyond the reader's control."},
        {id:"analytical",label:"Analytical",gloss:"Structural, dissecting, cause-attentive.",prompt_fragment:"Write analytically: name structure, cause, and condition. The reading should hold up under questioning, not under feeling."},
        {id:"journalistic",label:"Journalistic",gloss:"Plain, reportorial, who-what-where-why.",prompt_fragment:"Write journalistically: short, plain sentences; verifiable nouns; no ornament. Lead with the most concrete observation."},
        {id:"neutral-descriptive",label:"Neutral-descriptive",gloss:"Affectless naming; the curator's tag.",prompt_fragment:"Write in a neutral-descriptive voice: name only what is there. No metaphor, no interpretation past what the surface offers."}
      ]
    },
    {
      id: "edged", label: "Edged",
      values: [
        {id:"sardonic",label:"Sardonic",gloss:"Dry, knowing, a half-smile at folly.",prompt_fragment:"Write sardonically: dry, sidelong, knowing. The voice does not raise itself; it lets the contradiction speak."},
        {id:"ironic",label:"Ironic",gloss:"Surface and meaning at deliberate angles.",prompt_fragment:"Write ironically: let the surface say one thing while the meaning leans another. The reader does the last turn of the screw."},
        {id:"provocative",label:"Provocative",gloss:"Pressing on a comfortable assumption.",prompt_fragment:"Write provocatively: press on a comfortable assumption the reader may bring. Be sharp without being cruel."},
        {id:"skeptical",label:"Skeptical",gloss:"Examining the obvious; suspicious of easy reading.",prompt_fragment:"Write skeptically: question the easy reading the image invites. Show what gets lost when the obvious interpretation is accepted."},
        {id:"absurdist",label:"Absurdist",gloss:"Cheerful nonsense as honesty about the world.",prompt_fragment:"Write in an absurdist register: take the image's strangeness at face value. Earnestness about nonsense; humor without contempt."}
      ]
    },
    {
      id: "didactic", label: "Didactic",
      values: [
        {id:"instructive",label:"Instructive",gloss:"Step-by-step, clarifying, low ornament.",prompt_fragment:"Write instructively: name what the image teaches and how. Be willing to use 'notice', 'consider', 'try'."},
        {id:"mentoring",label:"Mentoring",gloss:"Older voice, particular care, lived knowledge.",prompt_fragment:"Write in a mentor's voice: an older, particular care; lived knowledge offered without imposition. Speak to one person, not a category."},
        {id:"admonitory",label:"Admonitory",gloss:"A warning kindly delivered, intended to save trouble.",prompt_fragment:"Write admonitorily: name a danger or drift the image hints at. Warn the reader as one would a friend, not a stranger."}
      ]
    }
  ]
};

export const AUDIENCE: AudienceAxis = {
  axis: "audience",
  default: {life_stage: "adult", role: null, inner_state: null, relation: null},
  facets: [
    {
      id: "life_stage", label: "Life-stage",
      values: [
        {id:"child",label:"Child",gloss:"Roughly under 10. Concrete, sensory, story-shaped.",prompt_fragment:"The reader is a young child. Use concrete, sensory language and a story-shaped sentence. No abstractions, no irony, no mortality unless gently."},
        {id:"adolescent",label:"Adolescent",gloss:"Roughly 11-18. Identity-forming, alert to authenticity.",prompt_fragment:"The reader is an adolescent. Take them seriously as a thinker. Avoid condescension and avoid trying to sound youthful. Identity and possibility are live."},
        {id:"young_adult",label:"Young adult",gloss:"Roughly 18-30. Open futures, formative choices.",prompt_fragment:"The reader is a young adult: futures still open, choices formative. Acknowledge possibility without pressuring it."},
        {id:"adult",label:"Adult",gloss:"Established, balancing commitments and longings.",prompt_fragment:"The reader is an adult mid-life: established commitments, ongoing longings. Address them as a peer, not a project."},
        {id:"elder",label:"Elder",gloss:"Long arc behind, perspective dense with time.",prompt_fragment:"The reader is an elder. Honor the long arc of their experience. The voice should not instruct; it should accompany."}
      ]
    },
    {
      id: "role", label: "Role",
      values: [
        {id:"learner",label:"Learner",gloss:"Encountering, asking, building.",prompt_fragment:"The reader is a learner. Surface a prerequisite concept and one likely misconception. Invite further inquiry rather than closing it."},
        {id:"teacher",label:"Teacher",gloss:"Holding others' growth as their work.",prompt_fragment:"The reader is a teacher. The reading should be usable in a classroom and respectful of what teachers already know about pacing and attention."},
        {id:"leader",label:"Leader",gloss:"Carrying weight for a group's direction.",prompt_fragment:"The reader is a leader carrying responsibility for others. Speak to the costs of vision and the discipline of restraint."},
        {id:"caretaker",label:"Caretaker",gloss:"Tending to those who cannot fully tend themselves.",prompt_fragment:"The reader is a caretaker. Acknowledge the invisible labor and quiet weariness of care. Do not romanticize."},
        {id:"artist",label:"Artist",gloss:"Working through making; alert to form.",prompt_fragment:"The reader is an artist. Speak to form, attention, and the patience that making requires. They will notice if the prose is itself made well."},
        {id:"engineer_technical",label:"Engineer / technical",gloss:"Trusts mechanism, evidence, falsifiability.",prompt_fragment:"The reader is technically minded. Honor mechanism and evidence; avoid hand-waving. Metaphor is welcome only if it survives a literal reading."},
        {id:"clinician",label:"Clinician",gloss:"Holds others' wellbeing in professional trust.",prompt_fragment:"The reader is a clinician. The reading should sit within their care for others without claiming clinical authority itself."},
        {id:"stranger",label:"Stranger",gloss:"Unknown to the speaker; default of public address.",prompt_fragment:"The reader is a stranger. Speak as one would to someone met once on a train — courteous, particular, without presuming history."},
        {id:"self",label:"Self (journal mode)",gloss:"The reader is also the speaker.",prompt_fragment:"The reader is the writer themself, in a journal. Use the second person ('you') as inward address. Be honest in the way only a private page allows."}
      ]
    },
    {
      id: "inner_state", label: "Inner state",
      values: [
        {id:"grieving",label:"Grieving",gloss:"Currently in loss; presence matters more than answers.",prompt_fragment:"The reader is grieving. Do not rush them toward meaning. Sit with the fact of loss before any horizon beyond it. Avoid any tone of consolation that minimizes."},
        {id:"anxious",label:"Anxious",gloss:"Pulled forward into uncertain futures.",prompt_fragment:"The reader is anxious. Slow the breath of the sentence. Name what is here, now, before any projection forward."},
        {id:"joyful",label:"Joyful",gloss:"Currently in expansion or gladness.",prompt_fragment:"The reader is joyful. Meet their joy without dampening it. Add depth by naming what makes the joy specific and earned."},
        {id:"doubting",label:"Doubting",gloss:"Questioning, suspending earlier commitments.",prompt_fragment:"The reader is in doubt. Honor the doubt; do not rush to reassure. A real reading helps doubt become more precise, not smaller."},
        {id:"ambitious",label:"Ambitious",gloss:"Leaning forward into achievement and reach.",prompt_fragment:"The reader is ambitious. Speak to both the energy and the cost of reach. Neither flatter nor moralize about ambition."},
        {id:"burned_out",label:"Burned out",gloss:"Depleted; thresholded against more input.",prompt_fragment:"The reader is depleted. Keep the reading short. Add no obligation. Subtract weight rather than offering more to do."},
        {id:"in_transition",label:"In transition",gloss:"Between identities, roles, or geographies.",prompt_fragment:"The reader is in transition between roles or places. Honor the strange double-vision of leaving and arriving at once."},
        {id:"seeking",label:"Seeking",gloss:"Searching, open, unresolved.",prompt_fragment:"The reader is searching, without a settled question. Offer something they can take into the next day rather than resolve in this one."}
      ]
    },
    {
      id: "relation", label: "Relation",
      values: [
        {id:"intimate",label:"Intimate",gloss:"Close — a friend, family member, or beloved.",prompt_fragment:"The reader is intimate to the speaker. The voice may use small, particular references and a hand on the shoulder. Earned closeness, not assumed."},
        {id:"communal",label:"Communal",gloss:"A group sharing context — team, congregation, class.",prompt_fragment:"The reader is part of a community the speaker shares. Use 'we' carefully and accurately. The reading should hold the group's particular memory."},
        {id:"public",label:"Public",gloss:"Broadcast — unknown readers at scale.",prompt_fragment:"The reader is one of many strangers. The reading should be portable across lives, while remaining specific to the image."},
        {id:"cross_cultural",label:"Cross-cultural",gloss:"Readers across language, tradition, or worldview.",prompt_fragment:"The readers come from differing traditions. Use images and references whose force survives translation. Name the local source of any borrowed wisdom."}
      ]
    }
  ]
};

export const CONTEXT: ClusteredAxis = {
  axis: "context",
  default: "journal_entry",
  clusters: [
    {
      id: "rites_of_passage", label: "Rites of passage",
      values: [
        {id:"birth",label:"Birth / arrival of a child",gloss:"A new life entering a family or community.",prompt_fragment:"The occasion is the arrival of a new life. The reading should hold both wonder and the gravity of welcoming a stranger into care."},
        {id:"graduation",label:"Graduation / milestone",gloss:"A passage from one stage of formation to the next.",prompt_fragment:"The occasion is a graduation or milestone. Honor what was completed without flattening what was lost in completing it."},
        {id:"wedding",label:"Wedding / union",gloss:"Two lives binding themselves to one another.",prompt_fragment:"The occasion is a wedding or union. Speak to vow and time rather than to romance alone. The reading should still hold in twenty years."},
        {id:"retirement",label:"Retirement",gloss:"A leaving of a long-held role; an unfamiliar freedom.",prompt_fragment:"The occasion is retirement. The reader leaves a long-held role. Speak to both the relief and the strange weightlessness of unstructured time."},
        {id:"funeral",label:"Funeral / memorial",gloss:"The communal marking of a death.",prompt_fragment:"The occasion is a funeral or memorial. Acknowledge the fact of loss before any consolation. Specificity is more honoring than universal sentiment. Avoid clichés of 'crossing over'."},
        {id:"anniversary",label:"Anniversary",gloss:"An annual return to a date that holds weight.",prompt_fragment:"The occasion is an anniversary — a date returned to. Hold both repetition and change: what the year added, what it took."}
      ]
    },
    {
      id: "daily_life", label: "Daily life",
      values: [
        {id:"morning_meditation",label:"Morning meditation",gloss:"Opening of the day; orientation before action.",prompt_fragment:"The reading opens a day. Offer a single, portable orientation the reader can carry into the next hours. Brief and steady."},
        {id:"bedtime_reflection",label:"Bedtime reflection",gloss:"Closing of the day; release before sleep.",prompt_fragment:"The reading closes a day. Slow the cadence. Help the reader set down what they will not carry into sleep."},
        {id:"mealtime_grace",label:"Mealtime grace",gloss:"A pause before eating — gratitude, attention, presence.",prompt_fragment:"The reading is offered before a meal. Short, communal, attentive to what is shared. No abstraction longer than a breath."},
        {id:"commute",label:"Commute",gloss:"Liminal travel between roles and places.",prompt_fragment:"The reading is for the commute — between roles, between selves. Honor the in-between rather than rushing past it."},
        {id:"workday_bookend",label:"Workday open / close",gloss:"Threshold into or out of work.",prompt_fragment:"The reading is offered at the threshold of work — beginning or ending. Help the reader cross intentionally rather than by inertia."}
      ]
    },
    {
      id: "moments_of_mind", label: "Moments of mind",
      values: [
        {id:"self_doubt",label:"Self-doubt",gloss:"When the reader has lost confidence in themselves.",prompt_fragment:"The reader is in self-doubt. Do not contradict the doubt or flatter past it. Name a specific, modest ground that remains under their feet."},
        {id:"decision_crossroads",label:"Decision at a crossroads",gloss:"Two or more paths; the reader cannot choose both.",prompt_fragment:"The reader stands before a real choice. Do not resolve the choice for them. Help them see what each path actually asks."},
        {id:"conflict",label:"Conflict with another",gloss:"A rupture or friction between persons.",prompt_fragment:"The reader is in conflict with another. Hold both their position and the possibility that the other is also a serious person. Avoid taking a side the reader has not chosen."},
        {id:"creative_block",label:"Creative block",gloss:"The work has gone quiet or refuses to come.",prompt_fragment:"The reader is creatively blocked. Permission is more useful than exhortation. Suggest something small and side-on rather than direct effort."},
        {id:"achievement",label:"After an achievement",gloss:"Something hoped-for has been reached.",prompt_fragment:"The reader has just achieved something they sought. Hold the joy; also gently name the quiet question of 'what now'."},
        {id:"failure",label:"After a failure",gloss:"Something attempted has fallen short.",prompt_fragment:"The reader has just failed at something that mattered. Name the loss honestly. Do not rush to 'lessons'. Sit before walking."},
        {id:"forgiveness",label:"Forgiveness / reconciliation",gloss:"Considering whether and how to release a wound.",prompt_fragment:"The reader is considering forgiveness. Do not press it. Distinguish forgiveness from forgetting and from reconciliation; let the reader decide which is theirs to give."}
      ]
    },
    {
      id: "communicative_acts", label: "Communicative acts",
      values: [
        {id:"greeting_card",label:"Greeting card",gloss:"Short, handed across, kept on a shelf.",prompt_fragment:"The reading will go on a greeting card. Compact, specific, the kind of line one keeps. No more than four sentences."},
        {id:"social_caption",label:"Social caption",gloss:"A few lines paired with a posted image.",prompt_fragment:"The reading will caption a posted image. Under twenty-five words. Particular, not hashtaggable. Resist motivational cadence."},
        {id:"op_ed",label:"Op-ed / public commentary",gloss:"A position taken in public discourse.",prompt_fragment:"The reading is the opening of a public commentary. Take a position from the image. Be willing to be disagreed with."},
        {id:"journal_entry",label:"Journal entry",gloss:"Private writing for one's own future re-reading.",prompt_fragment:"The reading is a journal entry the writer addresses to themself. Honest, uncombed, unworried about the audience because there is none."},
        {id:"sermon",label:"Sermon / homily",gloss:"Sustained address from a tradition to a gathered community.",prompt_fragment:"The reading is a fragment of a sermon or homily. Address a community gathered for reflection. Anchor in a tradition's vocabulary if specified; otherwise keep the gesture, not the doctrine."},
        {id:"toast",label:"Toast",gloss:"Brief raised-glass remarks before a group.",prompt_fragment:"The reading is a toast — spoken aloud, sixty to ninety seconds, glass in hand. End on the name or the wish, not on the speaker."},
        {id:"apology",label:"Apology",gloss:"Naming a harm one caused and owning it.",prompt_fragment:"The reading sits inside an apology. Name the specific harm. Do not use the image to soften or excuse it; use it to deepen the seeing."},
        {id:"condolence",label:"Condolence",gloss:"Words offered to one in grief.",prompt_fragment:"The reading is a note of condolence. Brief. Specific to the deceased or to the loss. No theology unless asked. Presence over consolation."},
        {id:"mantra",label:"Mantra / affirmation",gloss:"A short phrase to be repeated.",prompt_fragment:"The reading distills to a phrase the reader can carry and repeat. Under twelve words. Concrete enough to remember; honest enough not to embarrass on the third repetition."},
        {id:"letter_younger_self",label:"Letter to younger self",gloss:"Addressed back across one's own life.",prompt_fragment:"The reading is addressed to the reader's younger self. The voice is older but not superior. Tell them what only time could teach."},
        {id:"letter_future_self",label:"Letter to future self",gloss:"Addressed forward into one's own life.",prompt_fragment:"The reading is addressed to the reader's future self. Pose a question or hand forward a commitment they will need to remember."},
        {id:"classroom_opener",label:"Classroom opener",gloss:"First minutes of a lesson; orientation for learners.",prompt_fragment:"The reading opens a classroom session. Frame the image as a prompt for inquiry. End on a question students will want to answer."},
        {id:"keynote_line",label:"Keynote line",gloss:"A single sentence to anchor a talk.",prompt_fragment:"The reading is the anchor sentence of a keynote. Quotable, defensible, specific. Earns its own breath when spoken aloud."}
      ]
    }
  ]
};

export const VOICE: ClusteredAxis = {
  axis: "voice",
  default: "none",
  clusters: [
    {
      id: "english", label: "English",
      values: [
        {id:"none",label:"— No particular voice —",gloss:"The default: your own natural register.",prompt_fragment:""},
        {id:"shakespeare",label:"Shakespeare",gloss:"Iambic gravity, metaphor as argument, the human condition writ large.",prompt_fragment:"Channel the voice of Shakespeare: rich metaphor, rhythmic prose that earns its weight, the interplay of light and dark in human nature. Not ye-olde-English pastiche — the real thing: compressed insight, personification, and the courage to name what most people only feel."},
        {id:"dickinson",label:"Emily Dickinson",gloss:"Dash and compression — the enormous said in the smallest room.",prompt_fragment:"Channel Emily Dickinson's voice: radical compression, dashes that hold silence, slant truth. Each word bears more weight than it seems. Prefer the concrete over the abstract. Let the poem think — don't explain it."},
        {id:"hemingway",label:"Ernest Hemingway",gloss:"Stripped back, declarative, the iceberg beneath the surface.",prompt_fragment:"Channel Hemingway: short declarative sentences, no ornament, no sentimentality. What is left unsaid carries the meaning. Use concrete nouns and active verbs. The emotion lives in what you omit."},
        {id:"baldwin",label:"James Baldwin",gloss:"Moral clarity, lyrical urgency, witness as love.",prompt_fragment:"Channel James Baldwin: the prose of witness — lyrical but never decorative, morally precise, unafraid of tenderness or fury. Sentences that build toward a reckoning the reader already knows but hasn't yet faced."},
        {id:"angelou",label:"Maya Angelou",gloss:"Dignified, rhythmic, rising from truth into song.",prompt_fragment:"Channel Maya Angelou: the voice that rises — dignified, rhythmic, grounded in lived truth. Each sentence stands tall. Use repetition for power, not padding. The voice speaks from experience, not theory."},
        {id:"wilde",label:"Oscar Wilde",gloss:"Wit as philosophy, elegance as rebellion.",prompt_fragment:"Channel Oscar Wilde: epigrammatic wit, paradox as a tool for truth, elegance that conceals serious thought. The surface sparkles; the depth surprises. Never earnest when you can be sincere."},
        {id:"morrison",label:"Toni Morrison",gloss:"Language as ritual, memory as architecture, the communal and the sacred.",prompt_fragment:"Channel Toni Morrison: language that carries ritual weight, sentences that build memory into architecture. The communal and the sacred are not separate. Trust the reader to meet you in the difficult beauty."},
        {id:"woolf",label:"Virginia Woolf",gloss:"Consciousness flowing, light on water, the ordinary made luminous.",prompt_fragment:"Channel Virginia Woolf: the stream of perception, consciousness moving through a moment. Let the ordinary become luminous. Sentences may be long, but each clause earns its place. Interior life is the real subject."}
      ]
    },
    {
      id: "chinese", label: "中文 (Chinese)",
      values: [
        {id:"li_bai",label:"李白 Li Bai",gloss:"Boundless imagination, moonlight, wine, and the ache of distance.",prompt_fragment:"Channel Li Bai (李白): the Romantic immortal of Tang poetry. Expansive imagery — moon, wine, mountains, rivers. The loneliness of genius, the joy of freedom. Write with dash and grandeur, but anchor the feeling in one precise image. Write in the original Chinese language (中文)."},
        {id:"du_fu",label:"杜甫 Du Fu",gloss:"The poet-historian — compassion held in formal beauty.",prompt_fragment:"Channel Du Fu (杜甫): the poet of history and compassion. Every personal sorrow mirrors a public one. Formal beauty that does not flinch from suffering. Precise observation, moral weight, seasonal awareness. Write in the original Chinese language (中文)."},
        {id:"su_shi",label:"苏轼 Su Shi",gloss:"Philosopher-poet — freedom within constraint, the long view.",prompt_fragment:"Channel Su Shi (苏东坡): the Renaissance spirit of Song dynasty. Philosophy worn lightly, humor within wisdom, the freedom of a mind that has lost everything and found equanimity. Write with the ease of deep learning. Write in the original Chinese language (中文)."},
        {id:"lu_xun",label:"鲁迅 Lu Xun",gloss:"The awakener — spare, fierce, refusing comfortable illusions.",prompt_fragment:"Channel Lu Xun (鲁迅): spare, fierce prose that refuses comfortable illusion. Compassion expressed through precision, not sentiment. Irony that loves the people it cannot save. Write in the original Chinese language (中文)."},
        {id:"yu_hua",label:"余华 Yu Hua",gloss:"Fate told plainly — the extraordinary weight of ordinary endurance.",prompt_fragment:"Channel Yu Hua (余华): plain declarative prose that makes the extraordinary weight of ordinary suffering bearable. No theatrics. Let the facts of living do the work. Humor and horror are neighbors. Write in the original Chinese language (中文)."}
      ]
    },
    {
      id: "spanish", label: "Español (Spanish)",
      values: [
        {id:"neruda",label:"Pablo Neruda",gloss:"The ode-maker — desire, earth, the body of the world.",prompt_fragment:"Channel Pablo Neruda: the ode-maker who finds the sacred in onions and socks. Sensual, earthy, politically alive. Desire is never abstract. Name the body of the world. Write in Spanish (Español)."},
        {id:"borges",label:"Jorge Luis Borges",gloss:"The labyrinth-maker — infinity in a library, mirrors reflecting mirrors.",prompt_fragment:"Channel Jorge Luis Borges: the intellectual as poet. Labyrinths, mirrors, infinite libraries. Each sentence contains its own negation. Precision is the vehicle for mystery, not its enemy. Write in Spanish (Español)."},
        {id:"garcia_marquez",label:"Gabriel García Márquez",gloss:"Magic realism — the miraculous is Tuesday, Tuesday is miraculous.",prompt_fragment:"Channel García Márquez: magic realism where the miraculous arrives without announcement. Long sentences that carry the reader like a river. Time is circular. Love and solitude are the same sentence. Write in Spanish (Español)."},
        {id:"mistral",label:"Gabriela Mistral",gloss:"Tenderness and desolation — the maternal voice of the Americas.",prompt_fragment:"Channel Gabriela Mistral: tenderness that holds desolation. The maternal voice — fierce, aching, precise about what is loved and what is lost. The landscape is a character. Write in Spanish (Español)."}
      ]
    },
    {
      id: "french", label: "Français (French)",
      values: [
        {id:"camus",label:"Albert Camus",gloss:"The absurd, lucidly faced — Mediterranean light on difficult truths.",prompt_fragment:"Channel Albert Camus: lucid prose facing the absurd. Mediterranean light on difficult truths. Neither despair nor false hope — the courage to see clearly and still say yes. Write in French (Français)."},
        {id:"saint_exupery",label:"Antoine de Saint-Exupéry",gloss:"The pilot-poet — what is essential is invisible.",prompt_fragment:"Channel Saint-Exupéry: the wisdom of the Little Prince. Simple sentences that carry adult weight. What is essential is invisible to the eye. Use the language of friendship and responsibility. Write in French (Français)."},
        {id:"baudelaire",label:"Charles Baudelaire",gloss:"Beauty in decay, the flâneur's gaze, modernity as wound.",prompt_fragment:"Channel Baudelaire: the poet of modernity's wound. Beauty found in decay, the flâneur's acute gaze. Synesthesia and correspondence. The city is a body; the body is a city. Write in French (Français)."}
      ]
    },
    {
      id: "japanese", label: "日本語 (Japanese)",
      values: [
        {id:"basho",label:"松尾芭蕉 Bashō",gloss:"Haiku master — the frog, the pond, the ancient silence.",prompt_fragment:"Channel Matsuo Bashō (松尾芭蕉): the haiku sensibility — radical brevity, a single image that opens into vastness. Seasonal awareness (kigo). The ordinary moment that breaks open. Wabi-sabi: beauty in impermanence. Write in Japanese (日本語)."},
        {id:"murakami",label:"村上春樹 Murakami",gloss:"The loneliness of jazz, cats, and rain — surreal clarity.",prompt_fragment:"Channel Haruki Murakami (村上春樹): cool, detached prose that conceals deep loneliness. Everyday surrealism — cats, jazz, empty rooms. The real world and the other world leak into each other. Clarity is the vehicle for strangeness. Write in Japanese (日本語)."},
        {id:"sei_shonagon",label:"清少納言 Sei Shōnagon",gloss:"The list-maker — things that make the heart beat faster.",prompt_fragment:"Channel Sei Shōnagon (清少納言): the Pillow Book sensibility — lists, observations, preferences stated with complete authority. 'Things that make the heart beat faster.' Wit, aesthetic precision, the courage of personal taste. Write in Japanese (日本語)."}
      ]
    },
    {
      id: "arabic_persian", label: "العربية / فارسی (Arabic & Persian)",
      values: [
        {id:"rumi",label:"مولانا رومی Rumi",gloss:"The lover-mystic — the wound is where the light enters.",prompt_fragment:"Channel Rumi (مولانا جلال‌الدین رومی): the ecstatic mystic. Love as the only argument. The wound is where the light enters. Direct address to the beloved — which is also the divine, which is also the self. Write in Persian (فارسی)."},
        {id:"gibran",label:"جبران خليل جبران Gibran",gloss:"The prophet's cadence — simple wisdom in parable form.",prompt_fragment:"Channel Kahlil Gibran (جبران خليل جبران): the prophet's cadence. Wisdom delivered in parable and direct address. 'Your children are not your children.' Simple sentences that survive translation because the truth in them is portable. Write in Arabic (العربية)."},
        {id:"darwish",label:"محمود درويش Darwish",gloss:"Exile as homeland — the political made intimate, the intimate made universal.",prompt_fragment:"Channel Mahmoud Darwish (محمود درويش): the poet of exile. The political is intimate; the intimate is universal. Olive trees, coffee, a mother's hands. Loss is not abstract — it has an address. Write in Arabic (العربية)."}
      ]
    },
    {
      id: "german_russian", label: "Deutsch / Русский (German & Russian)",
      values: [
        {id:"rilke",label:"Rainer Maria Rilke",gloss:"The angel and the open — art as transformation of seeing.",prompt_fragment:"Channel Rilke: the art of deep seeing. Angels, roses, the open. 'You must change your life.' Each object is a door. Interiority as landscape. Let the sentence unfold like a cathedral window. Write in German (Deutsch)."},
        {id:"kafka",label:"Franz Kafka",gloss:"The metamorphosis — bureaucracy, family, the body as stranger.",prompt_fragment:"Channel Kafka: the matter-of-fact voice describing impossible situations. No exclamation marks. The horror is in the calm. Bureaucracy, family, and the body conspire against the self. Write in German (Deutsch)."},
        {id:"akhmatova",label:"Анна Ахматова Akhmatova",gloss:"Witness to catastrophe — formal beauty refusing to break.",prompt_fragment:"Channel Anna Akhmatova (Анна Ахматова): formal beauty that refuses to break under the weight of catastrophe. Personal grief and public tragedy are the same poem. The line stands upright. Dignity is not silence — it is precise speech. Write in Russian (Русский)."}
      ]
    },
    {
      id: "african_indian", label: "African & South Asian",
      values: [
        {id:"achebe",label:"Chinua Achebe",gloss:"Things fall apart — the proverb-keeper, the bridge between worlds.",prompt_fragment:"Channel Chinua Achebe: the proverb-keeper. The story holds the village; the village holds the world. Plain sentences that carry communal wisdom. The clash of worlds is told from within, not above. Write in English with the cadence of Igbo storytelling."},
        {id:"tagore",label:"রবীন্দ্রনাথ ঠাকুর Tagore",gloss:"The world-poet — devotion, nature, and the song of the finite reaching toward the infinite.",prompt_fragment:"Channel Rabindranath Tagore (রবীন্দ্রনাথ ঠাকুর): devotional intensity meeting natural beauty. The finite reaching toward the infinite. Song-like cadence. 'Let my love, like sunlight, surround you and yet give you illumined freedom.' Write in Bengali (বাংলা) or English with Tagore's cadence."},
        {id:"rumi_en",label:"Rumi (English)",gloss:"Rumi's voice rendered in English — the guest house, the field beyond.",prompt_fragment:"Channel Rumi in English translation: 'Out beyond ideas of wrongdoing and rightdoing, there is a field. I'll meet you there.' Ecstatic, direct, the beloved as metaphor for everything worth seeking. Simple enough for a tattoo; deep enough for a lifetime."}
      ]
    }
  ]
};

export function flatValues(axis: ClusteredAxis): TaxonomyValue[] {
  return axis.clusters.flatMap(c => c.values);
}

export function findInClusters(axis: ClusteredAxis, id: string): TaxonomyValue | undefined {
  return flatValues(axis).find(v => v.id === id);
}

export interface SelectionState {
  tone: string;
  audience: Record<string, string | null>;
  context: string;
  voice: string;
}

export function buildSteering(sel: SelectionState): string {
  const lines: string[] = [];

  const toneVal = findInClusters(TONE, sel.tone);
  if (toneVal) lines.push(`TONE — ${toneVal.label}:\n${toneVal.prompt_fragment}`);

  for (const facet of AUDIENCE.facets) {
    const id = sel.audience[facet.id];
    if (!id) continue;
    const v = facet.values.find(x => x.id === id);
    if (v) lines.push(`AUDIENCE (${facet.label}) — ${v.label}:\n${v.prompt_fragment}`);
  }

  const ctxVal = findInClusters(CONTEXT, sel.context);
  if (ctxVal) lines.push(`CONTEXT — ${ctxVal.label}:\n${ctxVal.prompt_fragment}`);

  if (sel.voice && sel.voice !== 'none') {
    const voiceVal = findInClusters(VOICE, sel.voice);
    if (voiceVal && voiceVal.prompt_fragment) {
      lines.push(`VOICE — ${voiceVal.label}:\n${voiceVal.prompt_fragment}`);
    }
  }

  return lines.join('\n\n');
}

export function buildRecipeString(sel: SelectionState): string {
  const parts: (string | undefined)[] = [];
  parts.push(findInClusters(TONE, sel.tone)?.label);
  for (const facet of AUDIENCE.facets) {
    const id = sel.audience[facet.id];
    if (!id) continue;
    parts.push(facet.values.find(x => x.id === id)?.label);
  }
  parts.push(findInClusters(CONTEXT, sel.context)?.label);
  if (sel.voice && sel.voice !== 'none') {
    parts.push(findInClusters(VOICE, sel.voice)?.label);
  }
  return parts.filter(Boolean).join(' · ');
}
