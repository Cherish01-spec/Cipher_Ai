import SkyScene from "./SkyScene";
import useScrollChapters from "../../hooks/useScrollChapters";
import { Model, Braces, Feather } from "../ui/Icons";
import Brand from "../ui/Brand";

const voices = [
  [
    Model,
    "Standard AI",
    "Get a clear explanation.",
    "Silence falls just before dawn. The sky turns pale blue, and the first birds begin to sing.",
  ],
  [
    Braces,
    "Senior Developer",
    "Work through a coding problem.",
    "I’d model dawn as a gradual color transition. In CSS, animate the opacity of a pale blue layer over the night sky.",
  ],
  [
    Feather,
    "Creative Writer",
    "Shape a story or refine a draft.",
    "The last star held on a moment longer. Below it, a blackbird tried the first note of the day.",
  ],
];

// The middle response spans the aurora and star-trail panoramas.
const voiceByScene = [0, 1, 1, 2];

export default function Personas() {
  const [track, scene, selectScene] = useScrollChapters(voiceByScene.length);
  const selected = voiceByScene[scene];

  return (
    <section id="models" className="personas">
      <div className="wrap intro reveal">
        <div>
          <small>AI personas</small>
          <h2>
            Same question.
            <br />
            Different voices.
          </h2>
        </div>
        <p>
          Choose a persona to shape the answer. Compare a plain explanation, a
          developer’s approach, and a writer’s take on the same prompt.
        </p>
      </div>
      <div className="voice-track" ref={track}>
        <div className="dawn reveal">
          <div className="voice-sky" aria-hidden="true">
            <SkyScene key={scene} scene={scene} />
          </div>
          <div className="wrap dawn-content">
            <div>
              <small>Example prompt</small>
              <h3>“Describe the moment before sunrise.”</h3>
              <div className="voices">
                {voices.map(([Icon, name, caption], i) => (
                  <button
                    key={name}
                    title={caption}
                    aria-pressed={selected === i}
                    onClick={() => {
                      if (i !== selected) selectScene(voiceByScene.indexOf(i));
                    }}
                  >
                    <Icon />
                    {name}
                  </button>
                ))}
              </div>
            </div>
            <div aria-live="polite">
              <div className="answer" key={selected}>
                <div className="actions">
                  <Brand symbol decorative size={23} />
                  {voices[selected][1]}
                </div>
                <p>{voices[selected][3]}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
