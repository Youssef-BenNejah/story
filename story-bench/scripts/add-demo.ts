// Puts the demo lamp in the story data, for the 3D page. The app can delete it again with one click.
import { storyDir } from "../server/env.ts";
import { StoryFiles } from "../server/story-files.ts";
import { demoLamp } from "../src/objects/lamp.ts";
await new StoryFiles(storyDir()).addSample("weapons", demoLamp);
console.log("The demo lamp is added. Open Weapons and switch on Demo.");
