// Home – recipe data.
// cat: meals | stuff | nommies      method: stove | oven | airfryer | ferment
// For the meal plan (all optional):
//   supper: true = Eet may suggest it as a supper      mins: rough cooking time, start to finish
//   batch: true = good to cook double for leftovers    thaw / prep: reminder the evening before
// For Cook Plan, when several dishes are cooked for one meal (all optional):
//   cook: {
//     hold: minutes the dish can be ready early and wait (resting, keeping warm), so the oven can be shared
//     ahead: [{ do: "prep that can be done any time before cooking starts", mins: hands-on minutes }]
//     steps: [{ t: minutes before serving, do: "what to do", hands: hands-on minutes (default 2),
//               timer: minutes for a timer button, oven: [°C, minutes the oven is used at that heat],
//               last: true = stays just before serving when the dish is made ready early (like carving) }]
//   }
// Section type: ing (ingredients, can go on the grocery list) | step (tickable) | note
window.RECIPES = [
  {
    id: "kombucha", title: "Kombucha", sub: "", cat: "stuff", method: "ferment",
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "200g natural cane sugar",
        "2.5L brewed black tea (4 teabags)",
        "500ml kombucha starter"
      ]},
      { h: "Steps", type: "step", items: [
        "Steep the tea and then discard the teabags without squeezing them.",
        "Let the tea cool completely.",
        "Add the scoby and starter liquid. Leave 5cm space at the top.",
        "Cover with muslin cloth.",
        "Let ferment for 1–2 weeks away from direct light. Don't bump the jar. Needs air circulation.",
        "Pour into bottles and keep a little aside with the scoby for the next batch."
      ]},
      { h: "Second Ferment", type: "step", items: [
        "Add fruit and seal the bottle for flavour.",
        "Burp every day, otherwise it will explode."
      ]},
      { h: "Lemon & Ginger", type: "step", items: [
        "Add the zest and juice of 1 lemon and 1–2 tsp grated ginger to 750ml kombucha and mix well.",
        "Pour into a flip-top bottle and seal.",
        "Leave at room temperature for two to four days, tasting daily, until it has reached the desired level of carbonation and flavour.",
        "Strain and chill to serve."
      ]},
      { h: "Notes", type: "note", items: [
        "Don't try to grow a new scoby when the weather is really hot. It will get mould. Always have a mature scoby in hot weather! This is my own observation.",
        "Less sugar at the start.",
        "More oxygen during the first fermentation: wide opening, not too dense cloth.",
        "Whisk the mix before adding the scoby. This adds oxygen to the mix and should hopefully produce more carbonation."
      ]}
    ]
  },
  {
    id: "lemon-poppy-muffins", title: "Lemon Poppy", sub: "Muffins", cat: "nommies", method: "airfryer",
    cook: {
      steps: [
        { t: 35, do: "Muffins: whisk the eggs, oil, sour cream, sugar and vanilla. Gently stir in the flour, baking powder and salt (don't over mix). Fold in the blueberries, lemon and poppy seeds. Spoon into the moulds.", hands: 10 },
        { t: 25, do: "Muffins into the air fryer at 165°C for 15 minutes.", hands: 1, timer: 15 },
        { t: 10, do: "Muffins out. Let them cool for 5 to 10 minutes, then move them to a rack.", hands: 2 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "2 cups flour",
        "2 teaspoons baking powder",
        "Pinch of salt",
        "2 eggs",
        "3/4 cup (180 ml) lightly flavoured olive oil",
        "1 cup (250 ml) sour cream (OR Greek yoghurt) or milk",
        "1/2 cup (85 grams) brown sugar",
        "1 teaspoon vanilla bean paste (OR extract)",
        "Zest and juice of 2 lemons",
        "1/3 cup (40 grams) poppy seeds, PLUS extra to decorate",
        "OPTIONAL: 1 cup (100 grams) fresh or frozen blueberries, PLUS extra to decorate"
      ]},
      { h: "Steps", type: "step", items: [
        "Place the eggs, oil, sour cream, sugar and vanilla into a large bowl and whisk to combine.",
        "Add the flour, baking powder and salt and, using a wooden spoon, gently stir to combine. Do not over mix.",
        "Fold in blueberries, lemon zest and juice and poppy seeds.",
        "Bake for 15 minutes at 165°C (air fryer). Allow the muffins to cool for 5–10 minutes before placing on a wire rack to cool completely."
      ]}
    ]
  },
  {
    id: "olywe", title: "Olywe", sub: "", cat: "stuff", method: "stove",
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "250g sout",
        "4,5l water",
        "250ml bruin asyn",
        "60ml olie"
      ]},
      { h: "Steps", type: "step", items: [
        "Was die olywe deeglik.",
        "Sny 'n gleuf (slit) in elke olyf met 'n skerp lem."
      ]},
      { h: "Week 1 & 2", type: "step", items: [
        "Plaas olywe in water.",
        "Spoel olywe elke oggend en aand met vars water af.",
        "Herhaal vir 2 weke."
      ]},
      { h: "Week 3", type: "step", items: [
        "Spoel olywe goed af.",
        "Laat lê in pekelwater vir 1 week lank (500g sout per 5 liter water)."
      ]},
      { h: "Week 4", type: "step", items: [
        "Spoel die olywe goed af; 3x.",
        "Laat lê in bruin asyn vir 1 dag lank (gebruik net genoeg asyn om die olywe in die houer te bedek)."
      ]},
      { h: "Week 5", type: "step", items: [
        "Haal olywe uit die houer en laat lê oop op die tafel vir ongeveer 3 uur lank.",
        "Plaas piekel in kastrol; bring tot kookpunt.",
        "Plaas olywe in bottels saam met wat ookal jy wil ingooi en gooi warm mengsel oor.",
        "Verseël.",
        "Laat staan 4 maande."
      ]}
    ]
  },
  {
    id: "savory-muffins", title: "Savory", sub: "Muffins", cat: "nommies", method: "airfryer",
    cook: {
      steps: [
        { t: 30, do: "Savoury muffins: beat the eggs, mix in everything else and scoop into the moulds, only 1/3 full.", hands: 8 },
        { t: 17, do: "Muffins into the air fryer at 175°C for 14 minutes.", hands: 1, timer: 14 },
        { t: 3, do: "Muffins out.", hands: 1 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "1.5 cup flour",
        "5ml baking powder",
        "Half cup grated cheese (or more if you like)",
        "3 ml salt",
        "2 eggs",
        "1/2 cup creamed spinach OR blanched broccoli",
        "1/3 cup plain yoghurt",
        "Garlic powder",
        "1 cup chopped up bits of chicken or ham or whatever is in the fridge",
        "1/2 cup milk"
      ]},
      { h: "Steps", type: "step", items: [
        "Beat the eggs.",
        "Add everything else and mix together.",
        "Scoop into muffin moulds (1/3 full, else it will overflow).",
        "Air fry at 175°C for 14 minutes."
      ]}
    ]
  },
  {
    id: "pannekoek", title: "Pannekoek", sub: "Dis al", cat: "nommies", method: "stove",
    cook: {
      ahead: [
        { do: "Make the pancake batter: sift the dry ingredients, whisk the eggs with the milk, water, lemon juice and oil, and stir it all together. Keep it in the fridge.", mins: 10 }
      ],
      steps: [
        { t: 30, do: "Pan on and start baking the pancakes. Keep the baked ones warm on a plate over a pot of simmering water.", hands: 28 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "240g (500ml) meel (2k)",
        "10ml bakpoeier (2tlp)",
        "2 ml sout",
        "2 eiers",
        "250 ml melk (1k)",
        "250 ml water (1k)",
        "12,5 ml suurlemoensap of asyn (1etlp)",
        "25 ml olie (2etlp)"
      ]},
      { h: "Steps", type: "step", items: [
        "Sif droë bestanddele saam.",
        "Klits eiers lig en skuimerig en roer vloeistof en olie in.",
        "Maak 'n holte in die droë bestanddele, gooi die nattes in en roer met 'n houtlepel.",
        "Bak die pannekoeke."
      ]}
    ]
  },
  {
    id: "liver-pate", title: "Liver", sub: "Pate", cat: "meals", method: "stove",
    cook: {
      ahead: [
        { do: "Make the pâté (about 2 hours, mostly simmering), put it into containers and let it set in the fridge. A day ahead is fine.", mins: 30 }
      ],
      steps: [
        { t: 10, do: "Pâté out of the fridge.", hands: 1 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "4 large onions, diced",
        "7 cloves garlic, chopped",
        "8 celery stalks with leaves and all, diced",
        "3g ground cloves",
        "5g ground coriander seeds",
        "4 chicken stock cubes",
        "± 2 cups boiled water",
        "750g salted butter",
        "1 whole liver from a large buck like kudu or eland, cubed"
      ]},
      { h: "Steps", type: "step", items: [
        "Fry up the onions, garlic and celery in a large pot.",
        "Sear the liver cubes in a hot pan and add to the onion mix.",
        "Add boiling water until everything is just covered.",
        "Add all the spices and stock cubes.",
        "Simmer for 1–2 hours uncovered. Stir occasionally to avoid burning. The water should evaporate somewhat.",
        "Use a stick blender to pulverise everything.",
        "Add butter and stir until melted.",
        "Decant into smaller containers before it cools down.",
        "Can be frozen."
      ]}
    ]
  },
  {
    id: "apple-cinnamon-muffins", title: "Apple Cinnamon", sub: "Muffins", cat: "nommies", method: "airfryer",
    cook: {
      steps: [
        { t: 35, do: "Muffins: mix the dry ingredients. Whisk the wet ingredients and stir in the dry ones. Fold in the apple, zest and lemon juice. Spoon into the moulds.", hands: 10 },
        { t: 25, do: "Muffins into the air fryer at 165°C for 15 minutes.", hands: 1, timer: 15 },
        { t: 10, do: "Muffins out. Let them cool for 5 to 10 minutes, then move them to a rack.", hands: 2 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "2 cups flour",
        "2 teaspoons baking powder",
        "Pinch of salt",
        "2 eggs",
        "3/4 cup (180 ml) lightly flavoured olive oil",
        "1 cup (250 ml) sour cream (OR Greek yoghurt) or milk",
        "1/2 cup (85 grams) brown sugar",
        "1 teaspoon vanilla essence",
        "1 tsp lemon zest",
        "1 tbsp lemon juice",
        "2 apples, grated"
      ]},
      { h: "Steps", type: "step", items: [
        "Mix the dry ingredients together.",
        "In a separate bowl, whisk the wet ingredients and add the dry ones to the mix.",
        "Fold in apple, zest and lemon juice.",
        "Bake for 15 minutes at 165°C (air fryer). Allow the muffins to cool for 5–10 minutes before placing on a wire rack to cool completely."
      ]}
    ]
  },
  {
    id: "cheesy-carrot-mash", title: "Cheesy Carrot", sub: "Mash", cat: "meals", method: "stove",
    cook: {
      ahead: [
        { do: "Peel and chop the carrots and potatoes. Keep them covered in cold water in the pot.", mins: 15 }
      ],
      steps: [
        { t: 35, do: "Carrots and potatoes on to boil until tender (about 20 minutes).", hands: 2, timer: 20 },
        { t: 12, do: "Drain, stir in the butter, cheese and nutmeg, and mash. Lid on to keep warm.", hands: 7 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "2 potatoes, diced",
        "6 carrots, diced",
        "1 tsp unsalted butter",
        "1/4 teaspoon nutmeg",
        "Handful grated cheese"
      ]},
      { h: "Steps", type: "step", items: [
        "Boil carrots and potatoes until tender.",
        "Stir in butter, cheese and nutmeg.",
        "Mash, cool, serve."
      ]}
    ]
  },
  {
    id: "onion-pickles", title: "Onion", sub: "Pickles", cat: "stuff", method: "stove",
    cook: {
      ahead: [
        { do: "Make the onion pickles at least 3 days before, so they're ready.", mins: 15 }
      ],
      steps: [
        { t: 2, do: "Onion pickles out of the fridge.", hands: 1 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "Onions",
        "1 cup water",
        "1 cup vinegar",
        "1 1/2 teaspoon salt",
        "2 tablespoons sugar",
        "Peppercorns"
      ]},
      { h: "Steps", type: "step", items: [
        "Slice onions thin.",
        "Add to boiled water and stand for 20 minutes.",
        "Add water, vinegar, salt and sugar to a pot, bring to the boil and remove from heat.",
        "Throw everything together.",
        "Store in the fridge.",
        "3 days later, eat 'em up."
      ]}
    ]
  },
  {
    id: "plaatkoekies", title: "Plaat", sub: "Koekies", cat: "nommies", method: "stove",
    cook: {
      ahead: [
        { do: "Mix the plaatkoekie batter until there are no lumps.", mins: 10 }
      ],
      steps: [
        { t: 25, do: "Very hot pan with a little oil. Spoon in the batter, flip when bubbles show on top, and take off when they puff up. Keep going until the batter is used.", hands: 23 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "500 ml koekmeel",
        "45 ml suiker",
        "2 ml sout",
        "20 ml bakpoeier",
        "2 eiers",
        "250 ml melk",
        "125 ml water",
        "15 ml stroop",
        "30 ml olie"
      ]},
      { h: "Steps", type: "step", items: [
        "Gooi als saam, meng goed dat al die klonte uit is.",
        "In 'n pannekoekpan, baie warm, klein bietjie olie.",
        "Skep lepels vol in en wag tot hulle begin borrels wys aan die bokant. Draai om.",
        "Wag tot hulle begin opblaas en haal af.",
        "Bedien met stroop of bovrol."
      ]}
    ]
  },
  {
    id: "egg-salad", title: "Egg Salad", sub: "Keto", cat: "meals", method: "stove",
    cook: {
      ahead: [
        { do: "Hard boil, peel and chop the eggs.", mins: 20 },
        { do: "Mix everything in a bowl, season, and keep it in the fridge.", mins: 10 }
      ],
      steps: [
        { t: 2, do: "Egg salad out of the fridge. Garnish with extra green onions.", hands: 1 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "7 large whole eggs (hard boiled, peeled, finely chopped)",
        "1/2 cup mayonnaise",
        "1 tsp lemon juice",
        "1 teaspoon mustard",
        "1/4 cup green onions (thinly sliced)",
        "2 stalks celery (finely chopped)",
        "1/2 teaspoon salt",
        "1/4 teaspoon pepper"
      ]},
      { h: "Steps", type: "step", items: [
        "Add all ingredients to a medium sized bowl and mix until thoroughly combined.",
        "Adjust seasoning as desired.",
        "Refrigerate or serve immediately.",
        "Garnish with extra green onions if desired."
      ]}
    ]
  },
  {
    id: "piesangbrood", title: "Piesang", sub: "Brood", cat: "nommies", method: "oven",
    cook: {
      hold: 60,
      steps: [
        { t: 85, do: "Oven on at 180°C. Cream the margarine and sugar, beat in the eggs one by one, fold in the banana, then add the dry ingredients and milk in turns.", hands: 15, oven: [180, 15] },
        { t: 70, do: "Banana bread into the oven for about an hour.", hands: 2, timer: 60, oven: [180, 60] },
        { t: 10, do: "Banana bread out. Let it cool a little before slicing.", hands: 1 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "125 g margarien",
        "1 1/2 k suiker",
        "3 eiers",
        "5 ml vanilla geursel",
        "1 k piesangpulp",
        "2 k meelblom",
        "2 t bakpoeier",
        "1/4 t koeksoda",
        "1/4 t sout",
        "2 e melk"
      ]},
      { h: "Steps", type: "step", items: [
        "Klits margarien en suiker tot mooi lig van kleur.",
        "Gooi eiers een vir een by en vou piesangpulp in.",
        "Voeg droë bestanddele om die beurt met melk by.",
        "Bak by 180°C vir ongeveer een uur."
      ]}
    ]
  },
  {
    id: "hawermoutkoekies", title: "Hawermout", sub: "Koekies", cat: "nommies", method: "oven",
    cook: {
      hold: 60,
      steps: [
        { t: 45, do: "Oven on at 180°C. Mix the dry ingredients and sugar, melt in the butter and syrup, add the bicarb and milk, and press it into the pan.", hands: 12, oven: [180, 10] },
        { t: 35, do: "Oat squares into the oven for 15 to 20 minutes.", hands: 1, timer: 18, oven: [180, 20] },
        { t: 15, do: "Out. Cut into squares while warm and soft, and leave in the pan for 10 to 15 minutes to firm up.", hands: 3, timer: 12 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "250 ml margarien (1k)",
        "1 L hawermout (4 x 250 ml / 4k)",
        "5 ml kaneel (1t)",
        "3 ml sout",
        "50 ml goue stroop (4e)",
        "10 ml koeksoda opgelos in 80 ml melk (halwe koppie melk)",
        "250 ml meelblom (1k)",
        "375 ml suiker (1 1/2 k)"
      ]},
      { h: "Steps", type: "step", items: [
        "Meng droë bestanddele en suiker.",
        "Smelt botter en stroop saam en voeg by.",
        "Voeg koeksoda en melk by.",
        "Meng goed.",
        "Druk mengsel vas in 'n rolkoekpan (wit bak, nie staal nie).",
        "Bak 15–20 minute teen 180°C (175°C in my simpel oond).",
        "Sny in blokkies terwyl nog warm en natterig.",
        "Laat staan 10 tot 15 minute in die pan tot dit hard is en haal dan uit."
      ]}
    ]
  },
  {
    id: "butternut-sop", title: "Butternut", sub: "Sop", cat: "meals", method: "oven",
    supper: true, mins: 105, batch: true,
    cook: {
      hold: 30,
      steps: [
        { t: 105, do: "Oven on at 180°C.", hands: 1, oven: [180, 15] },
        { t: 90, do: "Butternut cut side up on a tray, oil, salt and pepper. Roast for 70 to 90 minutes, until very tender.", hands: 5, timer: 75, oven: [180, 75] },
        { t: 15, do: "Scoop out the seeds, then scoop the flesh into the blender with the ginger and coconut milk. Blend until smooth.", hands: 8 },
        { t: 7, do: "Heat the soup in a pot, adding water or coconut milk until it's how you like it.", hands: 4, last: true }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "1 butternut squash (1.5kg / 3-pound), halved lengthwise",
        "2 tablespoons olive oil",
        "3/4 teaspoon salt, or to taste",
        "1/2 tsp ginger (coarsely chopped)",
        "1 can coconut milk/cream, or to taste"
      ]},
      { h: "Steps", type: "step", items: [
        "Preheat oven to 180°C (350°F).",
        "Place butternut squash cut side up on a baking tray. Drizzle with oil, sprinkle with salt and pepper. Bake for 70 to 90 minutes, or until it is very tender and the surface is caramelised.",
        "Scoop out seeds and discard. Scoop out the squash flesh and transfer to a food processor or blender. You can use a pot and an immersion blender as well.",
        "Add ginger and coconut milk. Blend until smooth. Adjust consistency and flavour with water and/or coconut milk until it has the texture you want.",
        "Heat in a pot before serving."
      ]}
    ]
  },
  {
    id: "pork-banger-pasta", title: "Pork Banger Pasta", sub: "With Basil Pesto", cat: "meals", method: "stove",
    supper: true, mins: 40, batch: true, thaw: "bangers",
    cook: {
      ahead: [
        { do: "Squeeze the meat out of the sausages, mix in the breadcrumbs and roll small balls. Keep them in the fridge.", mins: 15 },
        { do: "Dice the onion and red pepper.", mins: 5 }
      ],
      steps: [
        { t: 30, do: "Fry the onion and red pepper in olive oil until cooked.", hands: 6 },
        { t: 22, do: "Add the boiling water, cream and pesto. Medium heat, add the pork balls and turn them now and then.", hands: 4 },
        { t: 18, do: "Pasta into boiling water.", hands: 2, timer: 12 },
        { t: 4, do: "Break a ball open to check it's cooked through. Add the Parmesan and the sauce to the pasta and mix.", hands: 4 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "1 packet Eskort pork bangers",
        "1 packet Ina Paarman's Basil Pesto",
        "Half onion",
        "Half red pepper",
        "Freshly ground black pepper",
        "Pasta",
        "2 slices of bread, ground into crumbs (food processor)",
        "125ml fresh cream / milk",
        "2 cups boiling water",
        "Olive oil",
        "OPTIONAL: 1 cup grated Parmesan cheese"
      ]},
      { h: "Steps", type: "step", items: [
        "Squeeze the meat out of the sausages and discard the casings.",
        "Add the breadcrumbs and make into small balls.",
        "In a pan, heat olive oil, add finely diced onion and red pepper. Fry until cooked.",
        "Add boiling water, cream and basil pesto and stir through.",
        "Put on medium heat and add the pork balls, turning them occasionally and making sure they don't stick.",
        "Cook pasta on the side.",
        "Once the pasta is done, the sauce should be a bit thicker and the balls should be done. Break one open to be sure: we don't want to eat underdone pork!",
        "Add Parmesan and sauce to the noodles and mix everything together."
      ]}
    ]
  },
  {
    id: "chocolate-muffins", title: "Chocolate", sub: "Muffins", cat: "nommies", method: "airfryer",
    cook: {
      steps: [
        { t: 35, do: "Muffins: whisk the eggs, oil, sour cream, sugar, cacao and vanilla. Gently stir in the flour, baking powder and salt (don't over mix). Fold in the chocolate chips. Spoon into the moulds.", hands: 10 },
        { t: 25, do: "Muffins into the air fryer at 165°C for 15 minutes.", hands: 1, timer: 15 },
        { t: 10, do: "Muffins out. Let them cool for 5 to 10 minutes, then move them to a rack.", hands: 2 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "2 cups flour",
        "2 teaspoons baking powder",
        "Pinch of salt",
        "2 eggs",
        "3/4 cup (180 ml) lightly flavoured olive oil",
        "1 cup (250 ml) sour cream (OR Greek yoghurt) or milk",
        "1/2 cup (85 grams) brown sugar",
        "1 teaspoon vanilla bean paste (OR extract)",
        "Chocolate chips (optional)",
        "2 Tbsp cacao powder"
      ]},
      { h: "Steps", type: "step", items: [
        "Place the eggs, oil, sour cream, sugar, cacao and vanilla into a large bowl and whisk to combine.",
        "Add the flour, baking powder and salt and, using a wooden spoon, gently stir to combine. Do not over mix.",
        "Fold in chocolate chips.",
        "Bake for 15 minutes at 165°C (air fryer). Allow the muffins to cool for 5–10 minutes before placing on a wire rack to cool completely."
      ]}
    ]
  },
  {
    id: "frikadelle", title: "Frikadelle", sub: "Met Sous", cat: "meals", method: "stove",
    supper: true, mins: 60, batch: true, thaw: "mince",
    cook: {
      ahead: [
        { do: "Blend the bread, onion, stock cube, thyme, chili and soup powder. Mix into the mince, roll the balls and leave them in the fridge for at least 30 minutes.", mins: 20 }
      ],
      steps: [
        { t: 45, do: "High heat, cover the bottom of the pan with oil and brown the frikkadelle on both sides.", hands: 12 },
        { t: 33, do: "Arrange the balls in a circle with a space in the middle. Add the sauce ingredients and salt, bring to the boil, then medium heat.", hands: 4 },
        { t: 25, do: "Spoon sauce from the middle over the balls.", hands: 2 },
        { t: 12, do: "Sauce thicker? Turn the heat to low until serving.", hands: 1 }
      ]
    },
    sections: [
      { h: "Frikadelle", type: "ing", items: [
        "1 pakkie mince",
        "2 snye witbrood",
        "1 ui",
        "1 blokkie chicken stock cube",
        "5ml tiemie",
        "Knippie chili flakes",
        "10ml brown onion soup poeier",
        "Olie"
      ]},
      { h: "Sous", type: "ing", items: [
        "1 blik coconut milk",
        "1 blokkie chicken stock cube",
        "Knippie naeltjies",
        "Knippie chili flakes",
        "Knippie cumin",
        "Sout"
      ]},
      { h: "Steps", type: "step", items: [
        "Blend die volgende saam: brood, ui, 1 blokkie chicken stock cube, tiemie, chilli, sop poeier.",
        "Gooi by mince en maak bolle.",
        "Sit in die yskas om styf te word, so 30 min.",
        "Sit pan op hoë hitte en maak die bodem toe met olie. Sit bolle in en braai aan altwee kante bruin."
      ]},
      { h: "Sous", type: "step", items: [
        "Rangskik bolle in 'n sirkel met spasie in die middel.",
        "Gooi die res van die bestanddele by, en ook sout tot die sous nie meer so vreeslik soet is nie.",
        "Laat kook en sit plaat op medium.",
        "Druk/skep sous van die middel af oor die bolle sodat dit kan meng met die sous aan die buitekant van die sirkel.",
        "As die sous begin dikker en minder raak, sit plaat op laag tot opskeptyd."
      ]}
    ]
  },
  {
    id: "appeltert", title: "Appeltert", sub: "Ouma Nelia", cat: "nommies", method: "oven",
    cook: {
      hold: 30,
      steps: [
        { t: 70, do: "Oven on at 180°C. Cream the butter and sugar, add the dry ingredients, eggs and milk. Pour into a greased dish and spoon the chopped apples over.", hands: 15, oven: [180, 15] },
        { t: 55, do: "Apple tart into the oven for about 40 minutes, until cooked.", hands: 1, timer: 40, oven: [180, 40] },
        { t: 15, do: "Boil the sauce ingredients together.", hands: 5 },
        { t: 12, do: "Tart out. Pour the hot sauce over.", hands: 2 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "37.5 ml (3e) botter",
        "2 eiers",
        "250 ml (1k) meelblom",
        "Sout",
        "Melk",
        "Appels, fyngekap"
      ]},
      { h: "Sous", type: "ing", items: [
        "250 ml (1k) suiker",
        "250 ml (1k) room"
      ]},
      { h: "Steps", type: "step", items: [
        "Klop botter en suiker tot romerig.",
        "Voeg droë bestanddele, eiers en melk by.",
        "Gooi in 'n gesmeerde bak en skep fyngekapte appels bo-oor.",
        "Bak teen 180°C tot gaar.",
        "Kook sousbestanddele saam en gooi oor die warm tert."
      ]}
    ]
  },
  {
    id: "mixed-veggies", title: "Mixed Veggies", sub: "a la Mamma", cat: "meals", method: "stove",
    cook: {
      ahead: [
        { do: "Shred the cabbage and carrot and slice the onion. Keep them in the fridge.", mins: 15 }
      ],
      steps: [
        { t: 25, do: "Veggies into a large pan with the olive oil, soy sauce, pepper, butter and a little water. Steam on medium heat.", hands: 3 },
        { t: 10, do: "Water gone and veggies tender: add butter and fry on high until done. Salt to taste.", hands: 8 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "Chopped cabbage",
        "Grated carrot",
        "Chopped onion",
        "5ml soy sauce",
        "2 tbsp butter",
        "Olive oil",
        "Salt & black pepper to taste"
      ]},
      { h: "Steps", type: "step", items: [
        "In a large pan, add olive oil, cabbage, carrot, onion, soy sauce, pepper and butter.",
        "Add a little water to steam the veggies on medium heat.",
        "When the water has evaporated and the veggies are tender, add butter and fry some more on high heat until done.",
        "Salt to taste."
      ]}
    ]
  },
  {
    id: "hoender-pasta-sous", title: "Hoender Pasta", sub: "Sous", cat: "meals", method: "stove",
    supper: true, mins: 30, batch: true, thaw: "chicken",
    cook: {
      ahead: [
        { do: "Chop the onions and cut up the chicken. Keep the chicken in the fridge.", mins: 10 },
        { do: "Stir the flour with a little milk or cream into a smooth paste, then stir in the rest of the milk. Keep it in the fridge.", mins: 5 }
      ],
      steps: [
        { t: 30, do: "Pasta on, so it's ready with the sauce.", hands: 2, timer: 12 },
        { t: 28, do: "Fry the onions in oil with black pepper and thyme.", hands: 5 },
        { t: 22, do: "Add the chicken and fry until cooked.", hands: 8 },
        { t: 12, do: "Add a little milk and the stock cube and stir until melted. Pour in the flour mix and stir all the time until thick enough.", hands: 10 },
        { t: 2, do: "Pour the sauce over the pasta and mix.", hands: 2 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "Pasta",
        "Hoender, in blokkies gekap",
        "Uie",
        "Olie",
        "2 opgehoopte eetlepels meel",
        "300 ml melk of room",
        "1 chicken stock cube",
        "Swart peper",
        "5 ml tiemie (thyme)"
      ]},
      { h: "Steps", type: "step", items: [
        "Begin die pasta dieselfde tyd as die sous sodat dit gelyk gaar is.",
        "Kap uie, gooi in pan saam met olie, braai saam met swart peper en tiemie.",
        "Gooi hoender by en braai tot gaar.",
        "Gooi 'n bietjie melk by en die hoenderblokkie en roer tot hy gesmelt het.",
        "Gooi die meel en 'n klein bietjie melk/room in 'n maatbeker. Roer wild tot dit 'n paste vorm. Maak seker al die klonte is uit.",
        "Gooi bietjies-bietjies die res van die melk by tot dit als by is.",
        "Gooi die sous by die res van die goed in die pan.",
        "Roer aanhoudend tot dit dik genoeg raak.",
        "Gooi dit oor die klaar gekookte pasta en meng in."
      ]}
    ]
  },
  {
    id: "brood", title: "Brood", sub: "Met Kits Gis", cat: "stuff", method: "oven",
    cook: {
      hold: 60,
      ahead: [
        { do: "Mix the flour, yeast, salt and water. Cover and let it rise for 2 to 3 hours (or keep it in the fridge for up to 3 days).", mins: 5 }
      ],
      steps: [
        { t: 85, do: "Dough from the fridge? Take it out now. Dutch oven into the oven with the lid on, oven on at 230°C (220°C fan).", hands: 2, oven: [230, 30] },
        { t: 55, do: "Shape the dough with about 6 folds and flip it onto baking paper, seam side down.", hands: 5 },
        { t: 52, do: "Dough into the hot pot with the paper, lid on. Bake for 30 minutes.", hands: 3, timer: 30, oven: [230, 30] },
        { t: 22, do: "Lid off. Bake for 12 more minutes, until deep golden.", hands: 1, timer: 12, oven: [230, 12] },
        { t: 10, do: "Bread out. Cool on a rack for 10 minutes before slicing.", hands: 1, timer: 10 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "3 cups (450g) flour",
        "2 tsp instant or rapid rise yeast",
        "2 tsp cooking / kosher salt",
        "1 1/2 cups (375 ml) very warm tap water"
      ]},
      { h: "Dough Shaping", type: "ing", items: [
        "1 1/2 tbsp flour"
      ]},
      { h: "Steps", type: "step", items: [
        "Mix flour, yeast and salt in a large bowl. Add water, then use the handle of a wooden spoon to mix until all the flour is incorporated.",
        "Cover and leave on the counter for 2–3 hours until it doubles in volume.",
        "Optional – refrigerate for flavour development: at this stage you can either bake immediately (skip to Preheat oven) or refrigerate for up to 3 days.",
        "Take the chill out of refrigerated dough: if you refrigerated the dough, leave the bowl on the counter for 45–60 minutes while the oven is preheating. Cold dough does not rise as well.",
        "Preheat oven: put a dutch oven (26cm/10\" or larger) in the oven with the lid on. Preheat to 230°C/450°F (220°C fan) 30 minutes before baking.",
        "Shape dough: sprinkle the work surface with 1 tbsp flour and scrape the dough out of the bowl. Sprinkle the top with 1/2 tbsp flour.",
        "Using a dough scraper or anything of similar shape (cake server, large knife, spatula), fold the sides inwards (about 6 folds) to roughly form a roundish shape. Don't be too meticulous here. It's more about deflating the bubbles in the dough and forming a shape you can move.",
        "Transfer to paper: slide a large piece of baking paper (not wax paper) next to the dough, then flip the dough upside down onto the paper (seam side down, smooth side up). Slide it towards the middle, then reshape it into a round(ish) shape. Lopsided = more ridges = more crunchy bits!",
        "Dough in pot: remove the piping hot dutch oven from the oven. Use the paper to place the dough into the pot and put the lid on.",
        "Bake 30 minutes covered, then 12 minutes uncovered or until deep golden and crispy.",
        "Cool on a rack for 10 minutes before slicing."
      ]}
    ]
  },
  {
    id: "apple-cider-vinegar", title: "Apple Cider", sub: "Vinegar", cat: "stuff", method: "ferment",
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "6 cups water",
        "6 tbsp sugar",
        "6 apples"
      ]},
      { h: "Steps", type: "step", items: [
        "Mix sugar with some warm water to dissolve. Add apples and the rest of the water to a jar and weigh down the apples somehow (use the mother to do this if you have one!).",
        "Cover with cheesecloth and stir once or twice a day for the first week or two. Put the jar in a warm dark place, no direct sunlight. Two weeks to a month.",
        "Keep an eye out for stuff growing on top. Scoop it off and throw it away.",
        "When the apples sink to the bottom, strain, discard the apples and put the liquid in a jar. Cover with cheesecloth. This is the second fermentation: 3–6 weeks.",
        "Stir every 3–4 days. Taste test after 3 weeks. A mother should start forming somewhere during this time.",
        "When it's done, cover with a lid to stop the fermentation. Done."
      ]}
    ]
  },
  {
    id: "korean-mayak-eggs", title: "Korean", sub: "Mayak Eggs", cat: "meals", method: "stove",
    prep: "Make the eggs tonight, they go in the fridge overnight",
    cook: {
      ahead: [
        { do: "The day before: soft boil and peel the eggs. Mince and chop everything else, mix it in a container that seals, add the eggs and leave them in the fridge overnight.", mins: 25 }
      ],
      steps: [
        { t: 5, do: "Mayak eggs out of the fridge. Serve with rice.", hands: 2 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "½ cup water",
        "½ cup soya sauce",
        "¼ cup rice wine vinegar",
        "2 tbsp fresh ginger",
        "3 tbsp fresh garlic",
        "1 shallot (optional)",
        "3 green onions",
        "1 tbsp sesame oil",
        "3 tbsp sesame seeds (optional)",
        "7 soft boiled eggs"
      ]},
      { h: "Steps", type: "step", items: [
        "Mince, chop and crush everything and pour it together in a container that can seal properly.",
        "Shake or stir well.",
        "Add the eggs.",
        "Into the fridge overnight.",
        "Eat with rice!"
      ]}
    ]
  },
  {
    id: "koek-in-n-koppie", title: "Koek", sub: "In 'n Koppie", cat: "nommies", method: "oven",
    cook: {
      steps: [
        { t: 8, do: "Mix the wet and dry ingredients separately, then together.", hands: 4 },
        { t: 4, do: "Microwave for 2 minutes.", hands: 1, timer: 2 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "3 eetlepels meel",
        "3 eetlepels suiker",
        "1.5 eetlepels kakao",
        "Knippie sout",
        "Knippie bakpoeier",
        "1 eier",
        "2 eetlepels olie",
        "2 eetlepels melk",
        "Bietjie vanilla-essens"
      ]},
      { h: "Steps", type: "step", items: [
        "Meng al die nat en droë bestanddele apart.",
        "Gooi nat en droog bymekaar.",
        "Mikrogolf 2 min."
      ]}
    ]
  },
  {
    id: "wortelslaai", title: "Wortel", sub: "Slaai", cat: "salads",
    cook: {
      ahead: [
        { do: "Shred the carrots, chop the onion finely and mix everything. Keep it in the fridge.", mins: 15 }
      ],
      steps: [
        { t: 2, do: "Wortelslaai out of the fridge. Stir it once.", hands: 1 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "4 groot wortels",
        "1 ui",
        "1 tbsp sesame oil",
        "2 tbsp soy sauce",
        "1 tbsp rice vinegar",
        "1 lemon (juiced)",
        "1 tbsp sesame seeds",
        "2–3 tbsp chopped fresh cilantro (optional)",
        "'n Paar druppels chili oil"
      ]},
      { h: "Steps", type: "step", items: [
        "Shred die wortels met 'n peeler tot jy nie meer kan nie.",
        "Chop die ui baie fyn.",
        "Gooi als saam en meng."
      ]}
    ]
  },
  {
    id: "melktert", title: "Melktert", sub: "Celeste", cat: "nommies", method: "oven",
    cook: {
      ahead: [
        { do: "Make the melktert at least 3 hours before: it needs 2 to 3 hours in the fridge to set.", mins: 25 }
      ],
      steps: [
        { t: 5, do: "Melktert out of the fridge.", hands: 1 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "1 litre milk",
        "1 tablespoon butter (can be salted)",
        "2.5 tablespoons maizena",
        "2.5 tablespoons flour",
        "Pinch salt (unless you use salted butter)",
        "3 eggs",
        "1 cup sugar (gulp), but I personally use a bit less, like ¾ cup",
        "Packet Tennis biscuits",
        "Cinnamon"
      ]},
      { h: "Steps", type: "step", items: [
        "Heat the milk and butter.",
        "Tennis biscuits in the bottom of the dish for the crust.",
        "Mix together the eggs, salt, flour, maizena and sugar (until creamy).",
        "When the milk is hot (not boiling), add the egg mixture.",
        "Stir continuously to avoid lumps.",
        "Mixture will become thick & creamy (± 8 min).",
        "Add to your Tennis biscuits.",
        "Sprinkle cinnamon and refrigerate at least 2 to 3 hours."
      ]}
    ]
  },
  {
    id: "blomkoolrys", title: "Blomkool", sub: "Rys", cat: "meals", method: "stove",
    cook: {
      ahead: [
        { do: "Pulse the cauliflower to a couscous texture. Chop the onion and garlic.", mins: 10 }
      ],
      steps: [
        { t: 15, do: "Fry the onion and garlic in oil and butter until the onion is soft.", hands: 6 },
        { t: 8, do: "Add the cauliflower, salt and pepper and fry for 5 minutes on medium.", hands: 5, timer: 5 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "1/2 klein blomkoolkop",
        "1 ui, opgechop",
        "2 groot knoffelhuisies, opgechop (of 2 teelepels knoffel uit 'n blikkie)",
        "Sout",
        "Swart peper",
        "1 eetlepel botter (NIE MARGARIEN NIE)",
        "Olyfolie"
      ]},
      { h: "Steps", type: "step", items: [
        "Gooi die blomkool in die food processor en pulse tot dit ongeveer couscous se tekstuur het.",
        "Braai die uie en knoffel in die pan in olie en botter tot die ui gaar is.",
        "Gooi die blomkool, sout en peper by en braai nog so 5 minute op medium."
      ]}
    ]
  },
  {
    id: "bread-rolls", title: "Bread Rolls", sub: "Air Fryer Pull Apart", cat: "nommies", method: "airfryer",
    cook: {
      hold: 30,
      ahead: [
        { do: "Rub the butter into the flour with your fingers.", mins: 5 }
      ],
      steps: [
        { t: 45, do: "Warm the oil and butter until lukewarm. Add with the yeast to the dough and knead for 5 minutes.", hands: 10 },
        { t: 35, do: "Proof in the air fryer for 10 minutes at 60°C.", hands: 1, timer: 10 },
        { t: 25, do: "Shape balls, pack them into the basket and brush with egg wash.", hands: 8 },
        { t: 17, do: "Rolls into the air fryer for 15 minutes at 180°C.", hands: 1, timer: 15 },
        { t: 2, do: "Rolls out.", hands: 1 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "450 g plain flour",
        "75 g butter",
        "277 ml whole milk",
        "1 tbsp olive oil",
        "1 tbsp coconut oil",
        "5.5 g yeast",
        "Salt & pepper",
        "Egg wash (optional)"
      ]},
      { h: "Steps", type: "step", items: [
        "Rub butter into flour with your fingers.",
        "Heat oil & butter on the stove until lukewarm.",
        "Add oils & yeast to the dough.",
        "Knead for 5 minutes.",
        "Proof in the air fryer for 10 minutes at 60°C.",
        "Make balls and pack into the basket.",
        "Brush the tops of the rolls with egg wash and air fry for 15 minutes at 180°C/360°F."
      ]}
    ]
  },
  {
    id: "broccoli-slaai", title: "Broccoli", sub: "Slaai", cat: "salads",
    cook: {
      ahead: [
        { do: "Rinse, dry and finely chop the veggies. Fry the bacon and mix it with the broccoli and cauliflower while warm. Let it cool.", mins: 20 },
        { do: "Warm the sauce on the stove, mix everything, and season with white pepper and Aromat. Keep it in the fridge.", mins: 10 }
      ],
      steps: [
        { t: 2, do: "Broccoli slaai out of the fridge. Stir it once.", hands: 1 }
      ]
    },
    sections: [
      { h: "Slaai", type: "ing", items: [
        "1 kop broccoli",
        "1 kop blomkool",
        "1 pakkie spek",
        "½ pakkie cranberries",
        "½ pakkie sade (pampoen, pekan, whatever)",
        "Wit peper & Aromat"
      ]},
      { h: "Sous", type: "ing", items: [
        "1 koppie mayonnaise",
        "3 eetlepels wit asyn",
        "3 eetlepels wit suiker"
      ]},
      { h: "Steps", type: "step", items: [
        "Veggies: spoel af, maak droog, chop fyn.",
        "Braai spek, meng saam met die broccoli en blomkool terwyl warm. Laat dan afkoel.",
        "Meng sous, maak bietjie warm op die stoof.",
        "Gooi als saam en meng.",
        "Wit peper & Aromat na smaak."
      ]}
    ]
  },
  {
    id: "coconut-chicken-rice", title: "Coconut", sub: "Chicken & Rice", cat: "meals", method: "stove",
    supper: true, mins: 35, thaw: "chicken",
    cook: {
      ahead: [
        { do: "Slice the onions.", mins: 5 }
      ],
      steps: [
        { t: 35, do: "Fry the chicken until golden on both sides. Take it out and chop into bite-size pieces.", hands: 10 },
        { t: 25, do: "Fry the onions in the same pan until done.", hands: 5 },
        { t: 20, do: "Add half the coconut milk, the stock cubes, chili paste and flakes and stir. Then the rest of the coconut milk, the water, rice and chicken.", hands: 4 },
        { t: 16, do: "Once it boils, heat to low, lid on, for 10 minutes.", hands: 1, timer: 10 },
        { t: 6, do: "Stir, lid back on, 5 more minutes.", hands: 1, timer: 5 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "4 chicken breasts or 8 deboned chicken thighs",
        "2 onions, chopped",
        "4 chicken stock cubes",
        "2 cans coconut milk",
        "2 x 3/4 cans boiling water",
        "Chili paste to taste (optional)",
        "Chili flakes to taste (optional)",
        "2 cups rice (washed)",
        "Oil"
      ]},
      { h: "Steps", type: "step", items: [
        "Heat some oil in the pan. Fry the chicken until golden brown on both sides. Remove and chop into bite size pieces.",
        "Add the onions to the pan and fry until done.",
        "Add 1/2 a tin of coconut milk to the pan as well as the chicken stock cubes, chili paste and flakes. Stir until combined.",
        "Add the rest of the coconut milk, water, rice and chopped up chicken and stir.",
        "Wait for it to boil, then put on low heat, cover and let cook for 10 minutes.",
        "Give it a stir and cook covered for 5 more minutes."
      ]}
    ]
  },
  {
    id: "pan-fried-kob", title: "Pan-Fried Kob", sub: "Lemon Garlic Butter", cat: "meals", method: "stove",
    supper: true, mins: 15, thaw: "kob",
    cook: {
      steps: [
        { t: 12, do: "Pat the fish very dry, season it, and lightly dust the skin side with flour.", hands: 4 },
        { t: 8, do: "Heat the oil in a large pan over medium-high heat until shimmering.", hands: 1 },
        { t: 7, do: "Fish in skin side down, press for 10 seconds, and fry without moving for 4 minutes.", hands: 4, timer: 4 },
        { t: 3, do: "Flip, add the butter and garlic, and spoon the foaming butter over for 2 minutes.", hands: 2, timer: 2 },
        { t: 1, do: "Lemon juice and parsley over, and serve straight away.", hands: 1, last: true }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "2 kob fillets, skin on",
        "Ina Paarman's Zesty Lemon & Herb seasoning, to taste",
        "2 tablespoons cake flour, for dusting",
        "2 tablespoons oil",
        "60 g butter",
        "3 garlic cloves, crushed",
        "1 lemon, juiced",
        "2 tablespoons fresh parsley, chopped"
      ]},
      { h: "Steps", type: "step", items: [
        "Prep the fish: pat the fillets very dry with paper towel. Season with the Zesty Lemon & Herb seasoning, then lightly dust the skin side with the cake flour.",
        "Heat the pan: heat the oil in a large pan over medium-high heat until shimmering.",
        "Fry skin side down (4 minutes): place the fillets skin side down and press gently for 10 seconds so they don't curl. Fry without moving until the skin is golden and crisp.",
        "Flip and finish (2 minutes): flip, add the butter and garlic, and spoon the foaming butter over the fish until it flakes easily in the thickest part.",
        "Serve: squeeze over the lemon juice, scatter with the parsley and serve straight away."
      ]},
      { h: "Notes", type: "note", items: [
        "Thick fillets may need 1–2 extra minutes."
      ]}
    ]
  },
  {
    id: "mussels-white-wine", title: "Mussels", sub: "Garlic & White Wine", cat: "meals", method: "stove",
    mins: 30,
    pick: "1 kg fresh mussels in the shell",
    cook: {
      ahead: [
        { do: "Check for red tide warnings first. Scrub the mussels, pull off the beards, and throw away cracked ones or ones that stay open. Keep them cold under a damp cloth.", mins: 15 },
        { do: "Chop the onion, garlic and parsley.", mins: 5 }
      ],
      steps: [
        { t: 15, do: "Melt the butter in a large pot on medium. Fry the onion for 5 minutes, then the garlic for 1 minute.", hands: 7 },
        { t: 8, do: "Heat up, pour in the wine and boil for 2 minutes.", hands: 1, timer: 2 },
        { t: 6, do: "Mussels in, lid on, steam for 4 to 6 minutes, shaking the pot now and then.", hands: 2, timer: 5 },
        { t: 1, do: "Off the heat. Throw away any that stayed shut. Stir in the cream and parsley and serve with the lemon and bread.", hands: 2, last: true }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "1 kg fresh mussels in the shell",
        "40 g butter",
        "1 onion, finely chopped",
        "4 garlic cloves, crushed",
        "250 ml dry white wine",
        "125 ml fresh cream",
        "3 tablespoons fresh parsley, chopped",
        "1 lemon, cut into wedges",
        "Crusty bread, to serve"
      ]},
      { h: "Steps", type: "step", items: [
        "Check for red tide warnings first. If there is a warning for your area, don't eat the mussels. Cooking doesn't make them safe.",
        "Clean: scrub the mussels under cold water and pull off the beards. Throw away any that are cracked, or that stay open when you tap them.",
        "Melt the butter in a large pot over medium heat. Fry the onion until soft, about 5 minutes, then add the garlic for 1 minute.",
        "Turn the heat up, pour in the wine and let it boil for 2 minutes.",
        "Add the mussels, put the lid on and steam for 4 to 6 minutes, shaking the pot now and then, until the shells open wide.",
        "Take the pot off the heat. Throw away any mussels that stayed shut.",
        "Stir in the cream and parsley, and serve straight away with the lemon and bread."
      ]},
      { h: "Notes", type: "note", items: [
        "Taste the sauce before adding salt, because mussels are already salty.",
        "Keep fresh mussels cold under a damp cloth, not in water, and cook them the same day."
      ]}
    ]
  },
  {
    id: "roast-leg-of-lamb", title: "Roast Leg of Lamb", sub: "Garlic & Rosemary", cat: "meals", method: "oven",
    mins: 150, prep: "Push the garlic and rosemary paste into the lamb, cover it and put it back in the fridge",
    cook: {
      hold: 20,
      ahead: [
        { do: "Make the paste: chop the rosemary and mix it with the garlic, oil, salt and pepper. Make about 20 deep slits in the lamb, push the paste in, cover and put it back in the fridge. The night before is best.", mins: 15 },
        { do: "Slice the onions thickly and put them in a shallow roasting tray (not a deep pot, or the lamb stays pale).", mins: 5 }
      ],
      steps: [
        { t: 145, do: "Take the lamb out of the fridge.", hands: 1 },
        { t: 120, do: "Oven on at 220°C (fan 200°C).", hands: 1, oven: [220, 20] },
        { t: 100, do: "Wipe only the loose garlic bits off the top of the lamb (leave the garlic in the slits). Put it on the onions, top shelf, for 20 minutes.", hands: 5, timer: 20, oven: [220, 20] },
        { t: 80, do: "Only now, pour 1 cup water or stock around the lamb, not over it. Turn the oven down to 180°C (fan 160°C).", hands: 2, timer: 40, oven: [180, 40] },
        { t: 40, do: "Oven to its highest setting for colour. Start checking the lamb: about 55°C in the thickest part, away from the bone, for pink, or the fork test.", hands: 2, oven: [250, 15] },
        { t: 25, do: "Lamb out. Rest it in a warmed pot under loose foil, not the lid. Keep the tin and its juices for the gravy.", hands: 3 },
        { t: 10, do: "Carve the lamb across the grain.", hands: 8, last: true }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "2 kg leg of lamb, bone in",
        "2 tablespoons garlic from a jar, drained",
        "4 rosemary sprigs",
        "3 tablespoons olive oil",
        "2 teaspoons coarse salt",
        "1 teaspoon black pepper",
        "2 onions, thickly sliced",
        "1 cup water or stock"
      ]},
      { h: "Steps", type: "step", items: [
        "Make the paste (can be done the night before): chop the rosemary and mix it with the garlic, oil, salt and pepper.",
        "Pat the lamb dry and make about 20 small, deep slits all over. Push most of the paste into the slits and rub the rest over the lamb. Cover and keep in the fridge.",
        "Take the lamb out of the fridge 45 minutes before roasting. Heat the oven to 220°C (fan 200°C).",
        "Wipe only the loose garlic bits off the top of the lamb so they don't burn. Leave the garlic in the slits.",
        "Put the onions in a shallow roasting tray with the lamb on top. Don't use a deep pot: the lamb stays pale. Roast on the top shelf for 20 minutes.",
        "Only after the first 20 minutes, pour the water or stock around the lamb, not over it. Turn the oven down to 180°C (fan 160°C) and roast for about 60 minutes for pink. Start checking after 45 minutes: it's ready at about 55°C in the thickest part, away from the bone, or use the fork test in the notes.",
        "For colour, turn the oven to its highest setting for the last 15 minutes.",
        "Move the lamb to a warmed pot and cover it loosely with foil, not the lid, for 25 minutes. Don't skip this, it keeps the juices in.",
        "Make the gravy while it rests: see the Lamb Gravy recipe.",
        "Carve across the grain and serve with the gravy."
      ]},
      { h: "Notes", type: "note", items: [
        "With fresh garlic: use 6 cloves, cut into slivers. Push a sliver and a tuft of rosemary into each slit, then rub the lamb with the oil, salt and pepper just before roasting.",
        "Medium: roast for about 70 minutes at 180°C and take it out at 60°C.",
        "Well done: roast for 90 to 100 minutes at 180°C and take it out at 70°C.",
        "Frozen lamb needs a day or two in the fridge to thaw.",
        "No thermometer? Push a metal fork into the thickest part for 10 seconds, then touch the prongs to your wrist. Warm means pink and ready, hot means well done. Pinkish juice means medium.",
        "Too pink when you carve? Sear the slices for 1 to 2 minutes a side in a hot pan, or put the lamb back in the oven for 10 minutes.",
        "Small oven that only heats from below: use a shallow tray on the top shelf, and the highest setting at the end for colour."
      ]}
    ]
  },
  {
    id: "mustard-gammon", title: "Gammon", sub: "Garlic & Mustard", cat: "meals", method: "oven",
    mins: 170,
    cook: {
      hold: 10,
      ahead: [
        { do: "Mix the rub: mustard, oil, garlic powder, paprika, herbs and pepper. Cover and keep it aside.", mins: 5 },
        { do: "Check that the gammon fits in your pot with room for water to cover it.", mins: 2 }
      ],
      steps: [
        { t: 185, do: "Gammon into the pot, net still on, and cover with cold water. No salt. Bring to a gentle simmer (20 to 30 minutes), then keep it just simmering with the lid ajar. Top up with hot water if it's no longer covered.", hands: 5 },
        { t: 55, do: "Check the gammon is 70°C in the middle or passes the fork test (if not, simmer longer). Lift it out, cut off the net, peel off the skin, pat dry, score the fat and rub the mustard mix all over. If the fat came off with the skin, brush the mix on twice.", hands: 10 },
        { t: 45, do: "Oven up to 200°C (fan 180°C). Gammon in for 20 to 25 minutes, until browned.", hands: 2, timer: 25, oven: [200, 25] },
        { t: 20, do: "Gammon out to rest for 10 minutes.", hands: 1, timer: 10 },
        { t: 10, do: "Carve the gammon.", hands: 8 }
      ]
    },
    sections: [
      { h: "Ingredients", type: "ing", items: [
        "2 kg smoked gammon, raw",
        "3 tablespoons Dijon or wholegrain mustard",
        "2½ tablespoons olive oil",
        "2½ teaspoons garlic powder",
        "1⅓ teaspoons smoked paprika",
        "1⅓ teaspoons dried thyme or rosemary",
        "Black pepper, to taste"
      ]},
      { h: "Steps", type: "step", items: [
        "Check the packet: this method is for raw (uncooked) gammon. If yours is already cooked, see the notes.",
        "Put the gammon in a large pot, with its net still on, and cover it with cold water. Don't add salt. Bring to a gentle simmer, which takes 20 to 30 minutes. Keep the lid ajar.",
        "Once it simmers, cook for 20 minutes per 500 g plus 20 minutes extra (1 hour 40 minutes for 2 kg). It's done at 70°C in the middle. No thermometer: a fork slides in easily, the juices run clear and the prongs feel hot on your wrist after 10 seconds. If it isn't there yet, simmer it longer.",
        "Mix the mustard, oil, garlic powder, paprika, herbs and pepper. Heat the oven to 200°C (fan 180°C).",
        "Take the gammon out of the pot and cut off the net. Peel off the skin, pat it dry and score the fat. Rub the mustard mix all over. If the fat came off with the skin, brush the mix on twice and watch it so it doesn't burn.",
        "Brown in the oven for 20 to 25 minutes.",
        "Rest for 10 minutes, then carve."
      ]},
      { h: "With the roast lamb (lunch at 13:00)", type: "step", items: [
        "09:55: gammon into cold water, bring to a gentle simmer.",
        "10:15: lamb out of the fridge.",
        "10:40: oven on at 220°C (fan 200°C).",
        "11:00: lamb in.",
        "11:20: only now add the water or stock to the lamb, turn down to 180°C (fan 160°C).",
        "12:00: start checking the lamb, about 55°C for pink or the fork test. Oven to its highest setting for colour.",
        "12:05: gammon out of the pot if it's 70°C in the middle (or the fork test). Cut off the net, peel, dry, score and rub.",
        "12:15: lamb out to rest. Oven up to 200°C (fan 180°C), gammon in.",
        "12:40: gammon out to rest, carve the lamb.",
        "12:50: carve the gammon."
      ]},
      { h: "Notes", type: "note", items: [
        "Already cooked (ready to eat) gammon ONLY, 1 kg in the air fryer: mix 1½ tbsp mustard, 1¼ tbsp olive oil, 1¼ tsp garlic powder, ⅔ tsp smoked paprika, ⅔ tsp dried thyme or rosemary and black pepper.",
        "Pat the cooked gammon dry, rub it with the mix and wrap it loosely in foil. Air fry at 160°C (preheated) for 15–20 minutes, then open the foil and air fry at 190°C for 5–8 minutes until browned. Check that it's hot in the middle (74°C) and rest it for 5 minutes.",
        "Don't use the air fryer method for raw gammon. It won't cook through.",
        "Delicious with roasted vegetables, a fresh salad or cauliflower mash."
      ]}
    ]
  },
  {
    id: "green-beans", title: "Green Beans", sub: "Butter, Garlic & Chili", cat: "meals", method: "stove",
    mins: 25,
    cook: {
      ahead: [
        { do: "Put the beans, onion, garlic, chili flakes, butter, salt, pepper and water in a wide pan. Cover it and keep it in the fridge until it's time.", mins: 15 }
      ],
      steps: [
        { t: 35, do: "Beans on the stove: bring to the boil and keep bubbling on medium-high, uncovered, stirring now and then, until the water is gone (about 20 minutes).", hands: 2, timer: 20 },
        { t: 12, do: "Let the beans fry in the butter for 2 to 3 minutes, until the onion starts to brown. Taste, then lid on to keep warm.", hands: 4 }
      ]
    },
    sections: [
      { h: "Ingredients (serves 6)", type: "ing", items: [
        "750 g green beans, tops trimmed",
        "1 large onion, sliced",
        "1 tablespoon garlic from a jar",
        "½ teaspoon chili flakes (more if you like it hot)",
        "3 tablespoons butter",
        "1 teaspoon salt",
        "½ teaspoon black pepper",
        "1½ cups water"
      ]},
      { h: "Steps", type: "step", items: [
        "Put the beans, onion, garlic, chili flakes, butter, salt and pepper in a wide pan.",
        "Add the water. It should come about halfway up the beans.",
        "Bring to the boil, then keep it bubbling on medium-high, uncovered. Stir now and then.",
        "Cook for about 20 minutes, until the water has boiled away and the beans are tender.",
        "Let the beans fry in the butter for 2 to 3 more minutes, until the onion starts to brown.",
        "Taste, add more salt and pepper if needed, and serve."
      ]},
      { h: "Notes", type: "note", items: [
        "Beans soft but still water in the pan? Turn the heat up to boil it off quickly.",
        "Water gone but beans still too firm? Add a splash more water and keep going.",
        "For 3 people, halve everything except the water: use 1 cup.",
        "With fresh garlic: use 3 cloves, chopped."
      ]}
    ]
  },
  {
    id: "lamb-gravy", title: "Lamb Gravy", sub: "From the Roasting Tin", cat: "meals", method: "stove",
    mins: 15,
    cook: {
      steps: [
        { t: 35, do: "Gravy: spoon most of the fat off the lamb tin, leaving about 1 tbsp. Tin on the stove on medium heat. Stir in the flour and cook for 1 minute, squashing the onions.", hands: 3 },
        { t: 32, do: "Gravy: add the wine and let it bubble for a minute, scraping up the sticky bits. Slowly stir in the stock, then add the garlic, rosemary and jelly or chutney.", hands: 3 },
        { t: 29, do: "Gravy: simmer for 5 to 8 minutes until it coats a spoon. Pour in the juices from the resting meat, season, strain into a jug and keep it warm.", hands: 4, timer: 8 }
      ]
    },
    sections: [
      { h: "Ingredients (about 2 cups)", type: "ing", items: [
        "Onions and juices left in the lamb's roasting tin",
        "1 tablespoon flour",
        "1½ cups stock (a stock cube in hot water is fine)",
        "1 teaspoon garlic from a jar",
        "1 rosemary sprig",
        "Salt & pepper",
        "Optional: a splash of red wine",
        "Optional: 1 teaspoon redcurrant jelly or Mrs Ball's chutney"
      ]},
      { h: "Steps (while the lamb rests)", type: "step", items: [
        "Tip the tin a little and spoon off most of the fat, leaving about 1 tbsp.",
        "Put the tin on the stove on medium heat. Stir in the flour and cook for 1 minute, squashing the onions.",
        "Add the wine if you're using it and let it bubble for a minute, scraping up the sticky bits.",
        "Slowly stir in the stock, then add the garlic, rosemary and jelly or chutney.",
        "Simmer for 5 to 8 minutes until it coats a spoon. Pour in any juices from the resting lamb, season, and strain into a jug."
      ]},
      { h: "Notes", type: "note", items: [
        "If your tin can't go on the stove, scrape everything into a pot first.",
        "Too thick? Add a splash of stock or water. Too thin? Simmer a few minutes longer.",
        "Taste before adding salt: the tin juices and stock are already salty."
      ]}
    ]
  },
  {
    id: "coconut-rice", title: "Coconut Rice", sub: "In the Microwave", cat: "meals", method: "stove",
    mins: 25,
    cook: {
      ahead: [
        { do: "Rinse the rice until the water runs clear, then drain it.", mins: 5 }
      ],
      steps: [
        { t: 30, do: "Rice: in a big microwave bowl, crumble the stock cube into the boiling water and stir. Add the rice, coconut milk and salt and stir.", hands: 4 },
        { t: 26, do: "Rice into the microwave, uncovered, on high for 16 minutes. Stir once halfway.", hands: 1, timer: 8 },
        { t: 18, do: "Stir the rice and microwave it for the last 8 minutes.", hands: 1, timer: 8 },
        { t: 10, do: "Fluff the rice with a fork, cover with a plate and let it stand until serving.", hands: 2 }
      ]
    },
    sections: [
      { h: "Ingredients (serves 6)", type: "ing", items: [
        "2 cups basmati rice",
        "1 tin (400 ml) coconut milk",
        "2 cups boiling water",
        "1 chicken stock cube",
        "½ teaspoon salt"
      ]},
      { h: "Steps", type: "step", items: [
        "Rinse the rice until the water runs clear, then drain.",
        "In a large microwave-safe bowl, crumble the stock cube into the boiling water and stir until it dissolves.",
        "Add the rice, coconut milk and salt and stir.",
        "Microwave uncovered on high for 16 minutes, stirring once halfway.",
        "Fluff with a fork, cover with a plate and let it stand for 5 minutes before serving."
      ]},
      { h: "Notes", type: "note", items: [
        "Use a big bowl: coconut milk bubbles up a lot in the microwave.",
        "Still a bit wet after 16 minutes? Give it 2 more minutes. Too dry or firm? Stir in a splash of boiling water and microwave for 2 minutes.",
        "Taste before adding more salt: the stock cube is already salty."
      ]}
    ]
  }
];
