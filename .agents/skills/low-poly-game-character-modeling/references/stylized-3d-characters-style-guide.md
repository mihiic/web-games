# Style Guide: Stylized 3D Characters

## Art Direction: Anthropomorphic Cartoon Adventure

### 1. Style Identity

The visual direction is inspired by the character design and 3D art direction of the original Sly Cooper trilogy.

The objective is to create stylized anthropomorphic animal characters with a distinctive early-2000s 3D platformer aesthetic.

Characters should feel like inhabitants of a colorful cartoon adventure game.

The style combines:

- Cartoon anatomy.
- Elongated proportions.
- Angular, simplified geometry.
- Expressive animal features.
- Stylized clothing.
- Strong silhouettes.
- Clean, readable materials.
- Moderate polygon density.

The final result should feel like a polished PS2-era 3D character brought into a modern production pipeline without losing its original charm.

**IMPORTANT:** This is an original art direction inspired by Sly Cooper, not an instruction to reproduce existing copyrighted characters.

---

## 2. Overall Visual Philosophy

Characters should look like stylized 3D cartoon illustrations translated into game-ready geometry.

Avoid realistic human anatomy and photorealistic animal anatomy.

Instead, create a deliberate exaggeration of recognizable anatomical features.

The characters should be:

- Slim rather than bulky.
- Expressive rather than realistic.
- Angular rather than perfectly rounded.
- Stylized rather than anatomically accurate.
- Visually distinctive rather than generic.

Every character must have an identifiable silhouette.

The geometry should communicate personality.

A clever, agile character should look different from a strong, intimidating character even when viewed entirely in silhouette.

---

## 3. Body Proportions

Proportions are one of the most important aspects of this style.

Use elongated, slightly exaggerated anatomy.

### General humanoid proportions

Recommended starting proportions:

| Body part | Proportion |
| --- | --- |
| Total height | 6.5–7.5 head heights |
| Head | Relatively small compared to the body |
| Neck | Short and integrated into shoulders |
| Torso | Slim and elongated |
| Shoulders | Moderately wide |
| Waist | Narrow |
| Arms | Long and slender |
| Hands | Slightly oversized |
| Legs | Long and athletic |
| Feet | Moderately exaggerated |

These are starting guidelines, not rigid measurements.

### Body shape

The torso should have a defined chest, narrow waist and simplified abdomen.

Avoid excessive muscular definition.

Arms should be relatively thin, with recognizable shoulder, elbow and wrist transitions.

Legs should feel athletic and elongated.

Avoid realistic muscle bulges.

### Character-specific variation

Anthropomorphic species must retain their animal identity.

Examples:

**Foxes**

- Elongated muzzle.
- Pointed ears.
- Large expressive tail.
- Narrow, agile body.

**Raccoons**

- Distinctive facial mask.
- Rounded but angular muzzle.
- Ringed tail.
- Compact facial proportions.

**Cats**

- Pointed ears.
- Short muzzle.
- Long, flexible tail.
- Agile silhouette.

**Dogs**

- Distinctive muzzle shape.
- Expressive ears.
- Stronger jaw silhouette.

**Birds**

- Clearly defined beak.
- Wing-shaped arms when appropriate.
- Simplified feather structures.

Do not force every species into exactly the same head or body shape.

---

## 4. Head and Facial Design

The head is the primary personality-defining feature.

It must be immediately recognizable.

### Head geometry

Use simplified geometric forms.

Avoid:

- Perfect spheres.
- Completely realistic animal skulls.
- Excessively detailed facial anatomy.
- Overly smooth, generic shapes.

Prefer:

- Angular cheeks.
- Defined jawlines.
- Simplified muzzle geometry.
- Clear forehead shapes.
- Distinctive brow structures.

### Eyes

Eyes should be expressive and readable.

Use:

- Relatively large eye shapes.
- Clearly defined upper eyelids.
- Strong eyebrow shapes.
- Simple iris and pupil structures.

The eyes should communicate personality even when viewed at a distance.

Avoid overly realistic eyeball construction.

### Muzzle

The muzzle should be an important part of the silhouette.

Use simplified geometry with clear transitions between:

- Forehead.
- Nose bridge.
- Nose.
- Upper muzzle.
- Lower jaw.

Do not make the muzzle excessively rounded.

### Ears

Ears should reinforce species identity.

They should have:

- Clear silhouettes.
- Simplified inner-ear geometry.
- Controlled thickness.
- Clean attachment to the head.

### Facial expression

Characters should support a wide range of expressions.

Consider geometry and topology around:

- Eyebrows.
- Eyelids.
- Mouth.
- Jaw.

The neutral expression should already communicate the character's personality.

---

## 5. Low-Poly Modeling Language

The geometry must look intentionally simplified.

Do not simply decimate a high-poly model.

Build the character specifically for this visual style.

### Polygon characteristics

Prefer:

- Clearly defined polygon planes.
- Controlled angular transitions.
- Moderate polygon density.
- Clean quad-based deformation topology.
- Selective triangulation.
- Simplified anatomical forms.

Avoid:

- Excessive subdivision.
- Extremely dense meshes.
- Perfectly smooth surfaces.
- Random triangulation.
- Unnecessary bevels.
- Excessive geometric detail.

The character should have visible structural definition without looking crude.

### Surface construction

Use angular transitions to define forms.

For example:

- Cheeks should have recognizable planes.
- Shoulders should transition naturally into upper arms.
- Knees should have subtle geometric definition.
- Elbows should not be perfectly cylindrical.
- Hands should have clear palm and finger shapes.

Use geometry to communicate form rather than relying entirely on textures.

---

## 6. Topology and Edge Flow

Although the final appearance is low-poly, topology must remain production-ready.

Characters are intended for real-time games and must support skeletal animation.

### Required topology principles

Use clean deformation loops around:

- Shoulders.
- Elbows.
- Wrists.
- Hips.
- Knees.
- Ankles.
- Neck.

Use primarily quad topology in deformation areas.

Triangles are acceptable in:

- Flat surfaces.
- Clothing.
- Accessories.
- Non-deforming regions.
- Areas where triangulation improves efficiency.

Avoid:

- Long, thin triangles around joints.
- Unnecessary poles in deformation zones.
- Extremely uneven polygon density.
- Internal geometry.
- Unnecessary edge loops.

### Face topology

The face requires special attention.

Provide sufficient geometry around:

- Eyes.
- Eyebrows.
- Mouth.
- Jaw.
- Muzzle.

The topology should support facial expression changes when required.

Do not waste polygons on hidden facial surfaces.

### Tail topology

Animal tails are important silhouette elements.

They should have enough geometry to:

- Maintain their shape.
- Bend naturally.
- Support animation.
- Preserve distinctive patterns.

For ringed tails, use geometry and/or texture patterns that remain readable during movement.

---

## 7. Clothing and Accessories

Clothing is a major part of the visual identity.

Characters should look like stylized cartoon adventurers, thieves, explorers or other distinct personalities.

Clothing should be modeled as simplified, recognizable forms.

Examples:

- Jackets.
- Shirts.
- Trousers.
- Belts.
- Gloves.
- Boots.
- Hats.
- Scarves.
- Backpacks.

### Clothing geometry

Use clear silhouettes and simplified folds.

Do not create realistic fabric simulation geometry.

Clothing should have:

- Recognizable thickness where visible.
- Clean intersections.
- Simplified folds.
- Defined seams where visually important.
- Deliberate separation from the underlying body.

Avoid excessive wrinkles and micro-details.

### Accessories

Accessories should be exaggerated enough to remain readable during gameplay.

A belt buckle, hat, backpack or weapon should have a clear silhouette.

Avoid tiny details that disappear at normal game camera distances.

---

## 8. Materials and Color Palette

Use clean, stylized materials.

The original Sly Cooper visual language relies heavily on clear color separation.

### Material characteristics

Prefer:

- Matte or moderately glossy surfaces.
- Controlled roughness.
- Simple material definitions.
- Clear color blocking.
- Subtle color variation.

Avoid:

- Photorealistic materials.
- Excessive metallic surfaces.
- Strong procedural noise.
- Realistic skin shaders.
- Excessive surface imperfections.

### Color design

Use distinctive character palettes.

Each character should have:

- One dominant color.
- One secondary color.
- One or two accent colors.
- A small number of neutral colors.

Colors should be easy to distinguish in gameplay.

Use darker colors for:

- Shoes.
- Gloves.
- Belts.
- Shadows.
- Structural clothing elements.

Avoid excessive gradients and unnecessary color variation.

---

## 9. Shading and Lighting

The intended appearance is stylized, clean and slightly graphic.

Use:

- Clear directional lighting.
- Moderate ambient illumination.
- Readable shadows.
- Controlled highlights.
- Clean material response.

Flat shading can be used selectively.

Smooth shading should be used where it helps preserve the intended organic silhouette.

The model should not look like a collection of disconnected flat polygons.

The goal is a combination of simplified geometry and appealing cartoon presentation.

---

## 10. Polygon Budget

Suggested triangle budgets for this visual direction (reduced by 50%):

| Character type | Triangle budget |
| --- | ---: |
| Background NPC | 750–1,500 |
| Standard NPC | 1,500–2,500 |
| Main character | 2,500–4,500 |
| Detailed hero character | 4,500–7,000 |

These are initial targets, not strict limits.

Prioritize:

1. Silhouette.
2. Face.
3. Hands.
4. Tail or other defining animal features.
5. Clothing.
6. Hidden geometry.

Do not sacrifice deformation quality to achieve an arbitrary polygon count.

---

## 11. Animation Requirements

Characters should be designed with expressive animation in mind.

The style depends on body language and exaggerated movement.

The mesh should support:

- Walking.
- Running.
- Jumping.
- Climbing.
- Crouching.
- Sneaking.
- Turning.
- Facial expressions.

Pay particular attention to:

- Shoulder deformation.
- Hip deformation.
- Elbow bending.
- Knee bending.
- Tail movement.
- Head rotation.
- Ear movement.

Hands should be capable of expressing gestures.

Tails should be treated as important animated body parts, not decorative static geometry.

---

## 12. Silhouette and Character Readability

Every character must be recognizable from a distance.

Perform a silhouette test.

Render the character entirely black against a neutral background.

Check whether the following remain recognizable:

- Head shape.
- Ear shape.
- Body proportions.
- Tail.
- Clothing.
- Accessories.
- Overall personality.

If the character becomes generic in silhouette, revise the design.

Avoid unnecessary overlapping shapes that make the silhouette difficult to read.

---

## 13. Things to Avoid

The following styles are **NOT** appropriate:

- Photorealistic animal characters.
- Realistic human anatomy.
- Pixar-like highly rounded proportions.
- Extremely chibi proportions.
- Minecraft-like block geometry.
- Ultra-low-poly primitive characters.
- Smooth mobile-game mascot aesthetics.
- Excessively detailed modern AAA characters.
- Realistic fur.
- Excessive sculpted muscle definition.
- Randomly decimated geometry.
- Excessively smooth and featureless surfaces.

The target is a stylized, angular, expressive 3D cartoon character.

---

## 14. Final Quality Checklist

Before approving any character:

**Visual style**

- [ ] Recognizable anthropomorphic anatomy.
- [ ] Elongated stylized proportions.
- [ ] Angular but organic forms.
- [ ] Distinctive head silhouette.
- [ ] Expressive face.
- [ ] Readable tail and animal features.
- [ ] Consistent art direction.

**Modeling**

- [ ] Clean geometry.
- [ ] Intentional polygon distribution.
- [ ] No unnecessary subdivisions.
- [ ] No excessive bevels.
- [ ] Clean clothing geometry.
- [ ] Appropriate topology around joints.

**Game readiness**

- [ ] Appropriate triangle count.
- [ ] Valid UVs.
- [ ] Correct normals.
- [ ] Optimized materials.
- [ ] Rigging-compatible topology.
- [ ] Successful deformation tests.
- [ ] Correct game-engine export.

---

## 15. Final Art Direction Rule

Every character must look like it belongs in the same stylized anthropomorphic adventure game.

The characters should feel like expressive cartoon illustrations translated into optimized 3D models.

Think:

- Elongated anatomy.
- Distinctive animal features.
- Angular facial structures.
- Slim athletic bodies.
- Stylized clothing.
- Strong silhouettes.
- Clean colors.
- Simplified but intentional geometry.

The final result should evoke the charm of classic early-2000s 3D platformers while remaining suitable for modern real-time game production.

When making modeling decisions, **ALWAYS** prioritize visual consistency with this style guide over generic 3D modeling conventions.
