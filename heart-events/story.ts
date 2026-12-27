import type { Mood } from "../src/game/face.ts";

export type Speaker = "merchant" | "player";
export type Line = {
  speaker: Speaker;
  mood: Mood;
  text: string;
};

const myriam = (mood: Mood, text: string): Line => ({ speaker: "merchant", mood, text });
const founder = (mood: Mood, text: string): Line => ({ speaker: "player", mood, text });

export const opening = [
  myriam("smug", "That’s the fourth time I’ve counted the till, partner. Same answer every time."),
  myriam("bashful", "I was hoping you’d get here before I had to count it a fifth."),
];

// The chosen reply is the Founder's first line. Each walk through the event
// tells one story, with a different person taking the last step.
export const paths = [
  {
    name: "The Long Way",
    initiator: "merchant",
    lines: [
      founder("happy", "Can I walk you home?"),
      myriam("wink", "Three doors down? Hardly worth putting my boots on."),
      founder("smug", "We could go by the mill."),
      myriam("happy", "By the mill, over the bridge, once round the pond…"),
      founder("happy", "Twice, if you’ve got a good story."),
      myriam("laughing", "I ran out of stories on Tuesday! I spent half that walk telling you about a button."),
      founder("content", "Blue glass. Marlo bought it for his good coat."),
      myriam("surprised", "You remember that?"),
      founder("bashful", "All day long, little things happen and I think, “Wait till I tell Myriam.”"),
      founder("content", "Then you take my arm and start talking, and I forget every one of them."),
      myriam("bashful", "Oh, partner…"),
      myriam("thinking", "I used to lie awake at night planning how far I could get by morning."),
      myriam("tearful", "Tuesday night I lay there trying to think of one more thing to tell you about that button."),
      myriam("content", "I love you. I’d quite like to kiss you, if that’s all right."),
      founder("happy", "I love you too, Myriam. Come here."),
    ],
  },
  {
    name: "Two Cups",
    initiator: "player",
    lines: [
      founder("happy", "How’s that shelf holding up?"),
      myriam("smug", "One pine board, two brass brackets, four whole evenings in my kitchen. I ought to have a word with the carpenter."),
      founder("bashful", "Three evenings. On the fourth you made me tea."),
      myriam("happy", "And you stayed till the sun came up."),
      myriam("thinking", "You left your cup behind. This morning I washed it and put it up on that shelf beside mine."),
      myriam("worried", "Then I took it down again. Wrapped it in paper, tied it up with string, ready to give back."),
      founder("confused", "Did you want to give it back?"),
      myriam("sad", "No."),
      myriam("tearful", "Twenty years on the road, partner. Whenever I liked someone, I had to work out how to say goodbye by breakfast."),
      myriam("bashful", "I’m a little out of practice with tomorrow."),
      founder("content", "Leave my cup up there, Myriam."),
      founder("bashful", "I love you. I want to be the one who gets up first and puts the kettle on."),
      myriam("happy", "You’d have to get up awfully early."),
      founder("wink", "I know."),
      myriam("content", "I love you too."),
      founder("bashful", "May I kiss you?"),
      myriam("happy", "Please."),
    ],
  },
] satisfies { name: string; initiator: Speaker; lines: Line[] }[];
