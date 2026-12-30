import { PIP } from "./pip.ts";
import type { Person } from "../types.ts";

// Keep the same bond, gift history and portrait. The old pool was written for
// a character who couldn't move, including questions about a secret now told.
export const TRAVELLING_PIP: Person = {
  ...PIP,
  title: "Keeper of the road",
  traits: ["chatty", "dramatic", "ancient", "fond of detours"],
  want: "To find one new thing together every day, even on a road you know by heart.",
  talk: [
    [
      "I was going to say mind the puddle. But I’m quite high up and I’d like to see the splash.",
      "Everything on this side of the fence used to be a rumour. That’s a perfectly real chicken.",
      "Let me know if I’m heavy. I can hold my breath. Does that help? How about now?",
    ],
    [
      "I keep turning round to see who’s coming with us. Then I remember. It’s me. I’m coming with us.",
      "Did you know your left foot lands a little louder than your right? Pip’s been taking notes.",
      "I got my tail caught in a button this morning. Very interesting things, buttons. So many ways to go through a hole.",
    ],
    [
      "You used to have to walk all the way to the stone to ask me something. Go on, try it from here. Oh! That’s very good.",
      "When there are two roads to choose from, try telling me what would make you pick each one. There’s a little if statement in almost everything.",
      "Your scarf smells faintly of woodsmoke and bread. I’d like to sleep here again tonight.",
    ],
    [
      "Listen. I can hear your heart from here. Sometimes I count it to a hundred and sometimes I just listen.",
      "I thought when I was free I’d run as far as I could. Funny, isn’t it? This is six inches from where you used to lean in to tell me a secret.",
      "Sometimes you get a rune right and turn round to tell me. Then we bump noses. That’s my favourite part.",
    ],
  ],
  rain: [
    "You’re getting rained on and I’m under your hair. I feel there’s a lesson here about choosing a good roof.",
    "Those little rings in the puddles. I can see one land inside another. Who taught the rain to draw?",
  ],
  evening: [
    "I used to see a single light in that window. Now I know whose hands light it.",
    "One more turn before bed? A small turn. A very small turn that might go round the whole valley.",
  ],
  questions: [
    { id:"pip-road", minHearts:0, ask:"I’ve been appointed keeper of directions. Which way do we go when we’re lost?",
      choices:[
        { label:"Follow the sun", reply:"East in the morning, west in the evening. Bit of a walk at noon.", points:30 },
        { label:"Retrace our steps", reply:"Last step first. Like pulling a stack of letters off the top.", points:30 },
        { label:"Ask the next person", reply:"Oh, good. I’ve been practising my hello hello.", points:30 },
      ] },
    { id:"pip-scarf", minHearts:3, ask:"Now I can carry things, what shall I keep for you?",
      choices:[
        { label:"My place in a book", reply:"A bookmark! I can be long and flat if I concentrate.", points:30 },
        { label:"My best mistakes", reply:"All the ones that taught you something. That’s a very heavy bag.", points:40 },
        { label:"A secret", reply:"Right against my heart. I promise.", points:35 },
      ] },
  ],
  sayings: PIP.sayings?.filter(s => s.after === "observatory"),
};
