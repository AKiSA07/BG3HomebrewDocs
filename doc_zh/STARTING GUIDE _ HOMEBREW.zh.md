**起步指南：HOMEBREW**

鉴于 [Homebrew](https://www.nexusmods.com/baldursgate3/mods/9052?tab=description) 模组规模惊人，并且会给基础游戏带来大量改动，我认为一份面向新手的"起步"指南会最有用。如果你有任何问题或遇到故障，请务必查看我们非常活跃的 [**Discord**](https://discord.gg/9rez7RftbP)。

## **快速链接**

[**奇械师**](<Class - Artificer.zh.md>)

| [野蛮人](<Class - Barbarian.zh.md>) | [德鲁伊](<Class - Druid.zh.md>) | [圣武士](<Class - Paladin.zh.md>) | [术士](<Class - Sorcerer.zh.md>) |
| :---: | :---: | :---: | :---: |
| **[吟游诗人](<Class - Bard.zh.md>)** | **[战士](<Class - Fighter.zh.md>)** | **[游侠](<Class - Ranger.zh.md>)** | **[邪术师](<Class - Warlock.zh.md>)** |
| **[牧师](<Class - Cleric.zh.md>)** | **[武僧](<Class - Monk.zh.md>)** | **[游荡者](<Class - Rogue.zh.md>)** | **[法师](<Class - Wizard.zh.md>)** |

## ---

| [特质(Traits)](<Homebrew - Archetypes and Traits.zh.md>) |  | [种族](<Homebrew - Races.zh.md>) |
| :---: | :---: | :---: |
| **[专长(Feats)](<Homebrew - Feats.zh.md>)** | **[状态(Conditions)](https://docs.google.com/spreadsheets/d/1dEWQjv5lggHOv9AZp85qwchK9150jAMUYiEY0fRttiA/)** | **[夺心魔能力(Illithid Powers)](<Homebrew - Illithid Powers.zh.md>)** |
| **[法术与戏法(Spells & Cantrips)](<Sheet - Spells and Cantrips.zh.md>)** | **[物品：武器](<Sheet - Equipment and Weapons.zh.md>)** | **[物品：装备](<Sheet - Equipment and Weapons.zh.md>)** |

## ---

| [Mod 兼容性](#2-mod-compatibility) | [通用建议](#3-general-advice) | [关于难度的一点说明](#4-a-word-on-difficulty) | [以太悬置详解](#5-aether-suspension-explained) |
| :---: | :---: | :---: | :---: |

# **1. 完整文档**

# ---

## **1.1 游戏机制**

## **属性(Ability)**

Homebrew 中的每项属性都有新效果。这是本次大修的关键部分，并与其余系统一同进行了平衡。

**力量(Strength)：** 提高你使用近战武器时的命中率和伤害。当你的副手没有武器时，还会为所有造成的物理近战伤害施加一个额外的全局加成（每 2 点力量 +1 伤害）。

**敏捷(Dexterity)：** 穿着服装、轻甲(Light Armour)或中甲(Medium Armor)时，提高先攻(Initiative)和护甲等级(Armor Class)。

**体质(Constitution)：** 增加你的生命值(Hit Points)。穿着中甲或重甲(Heavy Armour)时，获得等同于体质加值(Constitution bonus)的物理伤害减免（物理 DR）。所有伤害减免都在伤害抗性(Resistance)之后计算。

**智力(Intelligence)：** 为所有法术和戏法造成的伤害施加额外全局加成（每 2 点智力 +1 伤害）。

**感知(Wisdom)：** 提高你的先攻（每 2 点感知 +1 先攻）。

**魅力(Charisma)：** 穿着中甲或重甲时，获得等同于魅力加值(Charisma bonus)的元素伤害减免（魔法 DR）。所有伤害减免都在伤害抗性之后计算。

## **原型(Archetypes) \[[链接](<Homebrew - Archetypes and Traits.zh.md>)\]**

所有人都可以在角色创建时选择一个原型。原型是强力增益，能帮助你从 1 级开始以非常明确的方式塑造你的角色：物理伤害抗性、更高重击概率等等。

## **护甲与盾牌(Armour & Shields) \[[链接](<Sheet - Equipment and Weapons.zh.md>)\]**

每件魔法物品都已改动。护甲和盾牌已全面标准化。护甲提供 14 的基础 AC，稀有(Rare)品质提高到 15，珍奇(Very Rare)和传奇(Legendary)品质提高到 16。所有服装现在都归类为轻甲。

**轻甲：** 将你的完整敏捷加值加入你的 AC。

**中甲：** 最多将 2 点敏捷加值加入你的 AC，并从体质加值获得物理伤害减免、从魅力加值获得魔法伤害减免，最多 2 点。

**重甲：** 获得等同于体质加值的物理伤害减免，以及等同于魅力加值的魔法伤害减免。所有伤害减免都在伤害抗性之后计算。

**盾牌：** 盾牌不再给予 AC 加值。取而代之的是，它们提供反应(Reaction)：将来袭攻击掷骰(Attack Roll)降低等同于你的熟练加值(Proficiency Bonus)的数值，并允许你以盾牌猛击(Shield Bash)或武器打击反击攻击者。

## **攻击(Attacks)**

武器攻击（包括徒手攻击）在大多数职业中遵循可预测的模式。以下特性决定每个职业能获得多少次攻击。

**额外攻击(Extra Attack)：** 当你使用动作(Action)进行武器或徒手攻击时，给予一次作为自由动作的额外攻击。除吟游诗人、武僧、术士、邪术师和法师外，所有职业都会获得额外攻击，不过有些职业通过子职业获得。

**精通额外攻击(Improved Extra Attack)：** 额外攻击现在改为每回合给予两个动作，而不是给予一次自由动作武器攻击（额外攻击会被替换）。野蛮人、战士、圣武士、游侠和游荡者在 9 级获得精通额外攻击。

**钢铁施法(Steel Cast)：** 当你使用动作施放法术或戏法时，给予一次作为自由动作的武器或徒手攻击。牧师和德鲁伊会在 9 级获得钢铁施法，若干专注武器的施法者子职业也会获得。

## **同调系统(Attunement System)**

所有角色现在都有一个同调(Attunement)数值，等于 12 加上其等级。装备魔法物品会根据稀有度消耗一定数量的同调点数。精良（Uncommon，绿色）物品消耗 1 点，稀有（Rare，蓝色）物品消耗 2 点，珍奇（Very Rare，紫色）物品消耗 3 点，传奇（Legendary，金色）物品消耗 4 点。

*可通过下载页面提供的可选附加组件移除此系统。*

## **戏法(Cantrips) \[[链接](<Sheet - Spells and Cantrips.zh.md>)\]**

所有戏法都已标准化。近战戏法造成 1d12 基础伤害，远程戏法造成 1d8。每个获得法术位(Spell Slot)的职业和子职业也会获得两个戏法。所有戏法均对所有职业开放。若干戏法现在有新的行为。

## **负重(Carry Weight)**

每个角色的负重略有提升。此外，你会发现一些物品的重量已降低。

## **角色创建(Character Creation)**

**背景(Backgrounds)：** 背景不再提供任何熟练项(Proficiencies)。它们现在只作为激励点(Inspiration)来源。

**特质(Traits)：** 你可以在角色创建时选择一个特质。特质是可选项，同时提供正面和负面效果（[**特质**](<Homebrew - Archetypes and Traits.zh.md>)）。

**原型：** 所有人都可以在角色创建时选择一个原型。原型是强力增益，能帮助你从 1 级开始以非常明确的方式塑造你的角色：物理伤害抗性、更高重击概率等等。

**职业(Classes)：** 每个职业都缩减为 5 个专门化子职业(Subclass)，每个子职业填补不同定位。所有非完整施法者(Full Caster)现在都会在 5 级内置获得额外攻击(Extra Attack)，并在 9 级获得精通额外攻击(Improved Extra Attack)。牧师和德鲁伊都会获得额外攻击，其余完整施法者至少有一个子职业会提供额外攻击。这些规则唯一的例外是圣武士（拥有 5 个子职业）和武僧（获得额外动作而非额外攻击）。

**生命值(Hit Points)：** 所有角色在 1 级获得基础 10 点生命值，加上体质调整值(Constitution modifier)。角色每次升级额外获得 6 点生命值，加上体质调整值。

**熟练项(Proficiencies)：** 所有职业都熟练使用所有武器和护甲。

**种族(Races)：** 所有种族都已标准化，并获得一到两个独特特性。

**豁免检定(Saving Throws)：** 没有任何职业会获得任何豁免检定熟练项。现在，对角色豁免的任何加值都很重要。

**技能(Skills)：** 所有角色在 1 级获得 4 个技能熟练项和 2 个技能专精(Skill Expertise)。所有技能均对所有职业开放。

## **状态(Conditions) \[[链接](https://docs.google.com/spreadsheets/d/1dEWQjv5lggHOv9AZp85qwchK9150jAMUYiEY0fRttiA/)\]**

游戏中几乎每个状态都已重做，以便在 Homebrew 的系统内运作。例如，强酸(Acid)状态会使护甲等级(Armour Class)降低等同于层数的数值，并使护甲提供的伤害减免失效。请阅读你的工具提示(Tooltips)。以下是几个例子：

**强酸(Acid)：** 现在每层使 AC 降低 1，直到达到 7 层，此时目标会腐蚀(Corroded)一回合，进一步降低 AC 并移除其物理抗性。

**流血(Bleed)：** 现在每回合造成目标最大 HP 的 5% 伤害。仍会逐回合递减。

**燃烧(Burning)：** 现在每跳造成 1d12 伤害。

**圣火(Holy Fire)：** 无限期持续，并且每跳造成 1d12 伤害。对亡灵(Undeads)造成双倍伤害。现在被视为诅咒(Curse)。

**开放伤口(Gaping Wounds)：** 现在以加法叠加，最多 7 层。每层使受到的伤害增加 1。

**闪电充能(Lightning Charges)：** 现在为你的武器额外提供 1d4 闪电伤害。达到 5 层时，你会变为特斯拉线圈(Tesla Coiled)一回合。处于特斯拉线圈时，进一步的近战攻击会向附近敌人弹射闪电束，每束造成 1d12 伤害。

**精神疲劳(Mental Fatigue)：** 现在达到七层时会造成疯狂(Madness)一回合。

**中毒(Poisoned)：** 每层造成可叠加的 1 点毒素伤害。达到 7 层时，移除所有层数，并使你的目标受到剧烈恶心(Intense Nausea)（无法采取动作）影响一回合。

**光耀法球(Radiating Orb)：** 如果生物在有七层或更多光耀法球时进行攻击，会触发致盲之光(blinding light)，使其自身及 3m 内所有盟友目盲(Blind)一回合。

## **消耗品(Consumables)**

治疗药水(Potions of Healing)已重做，会随你的熟练加值提高而成长。治疗药水在 1 级恢复 1d12 生命值。高等(Greater)变体恢复 2d12，优越(Superior)变体恢复 3d12，至上(Supreme)变体恢复 4d12。当你的角色达到 5 级和 9 级时，每种药水都会额外恢复 1d12 生命值。每瓶药水现在还会在 3 轮后再次治疗你相同数值（饮用另一瓶药水会刷新持续时间）。

灵药(Elixirs)已重构，以便更广泛地有用，而不是过度定义构筑(Build)。

手雷风格的武器显著更强，尤其是在低等级。

限时武器涂层(Weapon Coatings)现在以反应(Reaction)施加，并基于你的施法能力(Spellcasting Ability)成长。

## **伤害抗性(Damage Resistance)**

伤害抗性不再能通过使用魔法武器绕过。你要么需要拥有明确允许你绕过伤害抗性的特性，要么使用不同的伤害来源。

## **难度等级(Difficulty Class)**

基础难度等级(DC)是 8。所有魔法/精神效果都使用你的施法属性(Spellcasting Attribute)（在角色属性上以星标标示）来计算难度等级公式，而所有物理效果则使用你的力量和敏捷分数中较高者。许多消耗品会使用你的施法属性。

大多数对话中的难度检定也略有提高。

## **敌人(Enemies)**

Homebrew 中的敌人拥有比标准游戏高得多的生命值。如果使用可选难度附加组件，尤其如此。大多数 NPC 也拥有固定职业和随机子职业（某些 NPC 拥有固定子职业），并以与玩家相同的等级、相同的速率获得专长和被动。这些专长和被动是随机选择的，但会让敌人危险得多。

## **专长(Feats) \[[链接](<Homebrew - Feats.zh.md>)\]**

Homebrew 中的专长已全面重做，包括属性提升(Ability Improvement)选项。专长的设计意图是塑造并定义一个角色的玩法。

## **高低地修正(High/Low Ground Modifier)**

高度优势的加值和惩罚现在是 +/- 4，而不是默认的 +/- 2。

## **夺心魔能力(Illithid Powers) \[[链接](<Homebrew - Illithid Powers.zh.md>)\]**

夺心魔能力显著更强，但伴随严厉的缺点：选择学习夺心魔能力的角色，每项能力都会使其最大 HP 降低 2。

## **先攻(Initiative)**

先攻由 1d10 掷骰加上角色的敏捷调整值(Dexterity modifier)和任何其他相关加值决定。

## **激励点(Inspiration)**

激励点在任意时间都限制为单点。除此之外，本模组不改变激励点。

*可通过下载页面提供的可选附加组件移除此限制。*

## **禁制免疫(Lockdown Immunity)**

Boss（以及一些拥有战士被动的角色）不再能被震慑锁死。任何危险(Dangerous)或致命(Fatal)敌人在一个失能(Incapacitation)状态结束后，都会获得 3 回合禁制免疫。

## **长休(Long Rests)**

长休消耗 100（战术家(Tactician)为 200）营地资源(Camp Resources)。

*你仍然可以在自定义游戏(Custom Games)中使用原版选项调整长休资源消耗。*

## **被动(Passives)**

Homebrew 的主要特色之一是加入职业被动。每个职业都有 20 个被动列表，你会在 2、6、10 级各选择两个。在 4、8、12 级，你可以用一个专长交换来自另一个职业的 2 个被动。这个被动系统是 Homebrew 角色构筑如此有趣且复杂的核心。

## **种族(Races) \[[链接](<Homebrew - Races.zh.md>)\]**

每个种族都可用，并已通过一个小而有风味(flavorful)的加成重做。

## **技能(Skills)**

每个你熟练的(Proficient)技能都会给予一个小而有风味的加成：

**运动(Athletic)：** 负重能力加倍。

**特技(Acrobatic)：** 坠落伤害减少 50%。

**巧手(Sleight of Hand)：** 陷阱伤害减少 50%。

**隐匿(Stealth)：** 你可以穿过并越过其他角色移动和射击。

**奥术(Arcana)：** 你永久拥有侦测思想(Detect Thoughts)。

**历史(History)：** 所有技能检定获得 +1。

**调查(Investigation)：** 你不会受惊(Surprised)。

**自然(Nature)：** 你对中毒(Poisoned)具有优势。

**宗教(Religion)：** 你永久拥有死者交谈(Speak with the Dead)。

**驯兽(Animal Handling)：** 你永久拥有动物交谈(Speak with Animals)。

**洞察(Insight)：** 借机攻击(Opportunity Attacks)对你具有劣势(Disadvantage)。

**医药(Medicine)：** 制作药水时，如果你成功通过 DC 15 的检定，则制作两瓶而不是一瓶。

**察觉(Perception)：** 你在滑溜表面行走时，避免倒伏(Prone)的豁免检定具有优势。

**生存(Survival)：** 你的死亡豁免检定(Death Saving Throws)具有优势。

**欺瞒(Deception)：** 当你迟到加入战斗时，你不会跳过一个回合。

**表演(Performance)：** 当你被扔进深渊(Chasms)时，你不会坠落死亡。

**说服(Persuasion)：** 你对魅惑(Charm)效果具有优势。

## **法术(Spells) \[[链接](<Sheet - Spells and Cantrips.zh.md>)\]**

施法已被彻底大修。所有法术现在都以一环(1st level)施放，并可使用更高环级的法术位升环(Upcast)。升环会提供与该法术相关的加成，例如提高伤害、增加范围、额外目标等。并非所有法术都能从升环获益。法术之间也已标准化。伤害法术使用相近的骰子，区域法术使用相近的区域（少数例外），减益使用相近的持续时间，等等。

施法职业和子职业也有所改动。首先，每个施法职业或子职业现在要么是完整施法者(Full Caster)，要么是半施法者(Half Caster)。半施法者使用与完整施法者相同的法术位成长，但只每隔一级推进一次。法术位成长也不同于基础游戏。12 级时，完整施法者会拥有 1-3 环各 4 个法术位，以及 4-6 环各 2 个法术位。半施法者会拥有 1-3 环各 4 个法术位。

每个完整施法职业也会通过职业特性或可选被动获得某种形式的法术位恢复。吟游诗人是例外，没有恢复法术位的能力，不过其一个子职业允许吟游诗人在不消耗法术位的情况下施放法术。

所有施法者现在都使用已知法术(Spells Known)系统。牧师、德鲁伊、圣武士和法师不再提前准备(Prepare)法术。相反，每个完整施法者每级都会从其法术列表中学习 2 个法术。半施法者从其法术列表中学习 1 个法术。在职业等级 3、7、11 级时，施法者可以改为从任何法术列表中选择法术。吟游诗人和武僧（四象宗(Way of the Arcane)）较为特殊，因为他们没有法术列表，而是在每次获得法术时都可以从任何法术列表中选择。吟游诗人还进一步特殊：除逸闻学院(College of Lore)可选择 2 个外，每级只能选择单个法术。法师仍然能够从卷轴学习额外法术，但花费显著更高。

多职业施法者(Multiclassing Spellcasters)现在非常直观。不同于基础游戏，施法者不会为其他施法职业的成长作贡献。所有法术位都根据职业等级分别获得，然后相加。法术位可由角色拥有的任何施法职业使用。

*示例：一个拥有 3 级法师等级的角色会拥有 4 个一环法术位和 2 个二环法术位。如果该角色再取得 1 级吟游诗人等级，则会拥有 6 个一环法术位和 2 个二环法术位。*

## **饰品(Trinkets)**

得益于 [Discordant Instruments](https://www.nexusmods.com/baldursgate3/mods/9119)*,* 的完整整合，你会在世界中发现数十种饰品（可装备在乐器栏位的魔法物品）来补充你的构筑。这些饰品已被显著改动，以适配 Homebrew 模组的系统。

## **武器(Weapons) \[[链接](<Sheet - Equipment and Weapons.zh.md>)\]**

武器伤害已标准化。单手武器现在造成 1d8 伤害。双手武器以及副手无物时的两用武器(Versatile Weapons)现在造成 1d12 伤害。手弩(Hand Crossbows)造成 1d8 伤害，射程为 9m/30ft。所有其他远程武器造成 1d12 伤害，射程为 18m/60ft。每种武器类型都有 3 个不同的武器动作(Weapon Actions)。

一些武器类别也有新的行为。例如，长剑(Longswords)和长柄刀(Glaives)现在拥有灵巧(Finesse)属性。

力量还会作为全局力量调整值(Global Strength modifier)生效。如果你使用近战武器攻击且副手没有武器，你的力量调整值会加入伤害。从功能上说，这意味着敏捷和施法属性攻击者仍可从较高力量分数获益，而力量攻击者会应用两次力量调整值。

**双持(Dual Wielding)：** 当你使用主手武器进行基础攻击时，会自动进行副手攻击。副手攻击绝不会将你的攻击属性作为伤害加成，且许多效果只会以你的主手武器为目标或使用你的主手武器。

**空手自如(Free Handling)：** 当你持用单手武器，或副手无物地持用两用武器时，你会获得空手自如(Free Handling)状态。空手自如给予你的攻击掷骰和先攻掷骰 +2 加值，并每 3 回合提供一次额外动作。

**两用武器(Versatile Weapons)：** 两用武器可用于双持或空手自如。不同于单手武器，两用武器在空手自如时造成 1d12 伤害。手弩(Hand Crossbows)允许你使用你的反应(Reaction)攻击，只要你处于隐藏(Sneaking)或隐形(Invisible)状态。

**双手武器(Two-Handed Weapons)：** 双手重型武器（Great Weapons，非两用）获得名为压制(Overwhelm)的特殊特性。压制会将两倍熟练加值加入所有伤害掷骰。此外，当你攻击未命中时，你可以使用一个自由反应(Free Reaction)对目标造成你的压制伤害。双手长柄武器(Polearm Weapons)允许你每回合免费用长柄武器的柄部(Haft)打击一次，并拥有"触及(Reach)"属性。

此外，每种武器类型都有一个独特被动：

**战斧(Battle Axe)：** 当你的总生命值低于 75% 时，你将熟练加值加入该武器的伤害。

**木棒(Club)：** 使用此武器造成伤害时，你可能使目标眩晕(Daze)一回合。

**匕首(Dagger)：** 使用此武器从背后伤害敌人或物品时，你将熟练加值加入你的伤害掷骰。

**链枷(Flail)：** 掷出重击(Critical Hit)时，你可能迫使目标丢下其持有的武器。

**长柄刀(Glaive)：** 每回合一次，以自由动作使用长柄刀的柄部打击目标，造成转化为钝击(Bludgeoning)的正常伤害。

**巨斧(Great Axe)：** 使用此武器造成伤害时，你对目标 3m 内的所有敌人造成等同于你的力量调整值的伤害。

**巨棒(Great Club)：** 使用此武器造成伤害时，你无视所有形式的钝击(Bludgeoning)抗性。

**巨剑(Great Sword)：** 使用此武器造成伤害时，你无视所有形式的挥砍(Slashing)抗性。

**戟(Halberd)：** 使用此武器进行借机攻击(Opportunity Attack)时，可能使目标定身(Immobilize)。

**手斧(Hand Axe)：** 使用此武器造成伤害时，你可以造成等同于你的熟练加值的额外伤害，但你的攻击掷骰会降低相同数值。

**手弩(Hand Crossbow)：** 处于隐形(Invisible)或隐藏(Sneaking)状态时，你可以将所有远程武器攻击作为反应进行。

**重弩(Heavy Crossbow)：** 进行远程武器攻击时，你可以消耗 3m 的移动速度，以对敌人和物品造成等同于你的熟练加值的额外伤害，并无视其穿刺(Piercing)抗性。

**标枪(Javelin)：** 你可以用附赠动作(Bonus Action)投掷物体和生物。每回合一次，你可以用附赠动作投掷你的标枪。之后它会回到你身边。

**轻弩(Light Crossbow)：** 进行远程攻击掷骰时，你可以以 +5 攻击加值掷骰，代价是无法掷出重击(Critical Hit)。

**轻锤(Light Hammer)：** 使用此武器造成伤害时，你可能对目标施加弱腕(Weak Grip)一回合。

**长弓(Longbow)：** 你将力量调整值加入所有远程武器攻击造成的所有伤害。

**长剑(Longsword)：** 作为反应(Reaction)，你可以反击一次对你攻击掷骰失败的敌人。

**硬头锤(Mace)：** 伤害眩晕(Dazed)生物时，你掷出重击所需的数值降低 1。

**大锤(Maul)：** 使用此武器造成伤害时，你可能迫使目标倒伏(Prone)。

**钉头锤(Morningstar)：** 此武器额外造成 1d4 穿刺(Piercing)伤害。

**长矛(Pike)：** 使用此武器造成伤害时，你无视所有形式的穿刺(Piercing)抗性。

**长棍(Quarterstaff)：** 每回合一次，你可以使用你的附赠动作，可能迫使目标倒伏(Prone)。

**刺剑(Rapier)：** 当你 3m 内只有一个敌人时，此武器的所有攻击掷骰具有优势(Advantage)。

**弯刀(Scimitar)：** 作为自由反应(Free Reaction)，将来袭攻击掷骰降低等同于你的熟练加值的数值。

**镰刀(Sickle)：** 使用此武器造成伤害时，你可能使目标流血(Bleed)一回合。

**短弓(Shortbow)：** 你可以用附赠动作以劣势(Disadvantage)进行攻击。

**短剑(Shortsword)：** 处于隐形或隐藏状态时，你可以将所有近战武器攻击作为反应进行。

**矛(Spear)：** 当你使用此武器伤害位于触及(Reach)边缘的敌人时，你的攻击掷骰具有优势。

**三叉戟(Trident)：** 使用此武器造成伤害时，你可能使目标跛足(Cripple)一回合。

**魔杖(Wands)：** 你的基于法术的攻击掷骰(Spell based Attack Rolls)和你的难度等级(Difficulty Class)都会提高 2。

**战锤(Warhammer)：** 使用此武器造成伤害时，你可能使目标失衡(Off Balance)一回合。

**鹤嘴锄(War Pick)：** 使用此武器造成伤害时，对目标施加一层撕裂护甲(Shredded Armor)（-1 AC）。

## **1.2 职业(Classes)**

| Martial（近战） | Martial Caster（近战施法） | Spellcaster（施法者） | Half Caster（半施法者） |
| ----- | :---: | :---: | :---: |
| 奇械师 野蛮人 战士 圣武士 游侠 游荡者 | 吟游诗人（剑刃学院） 牧师 德鲁伊 术士（龙脉） 邪术师（刃之魔契） 法师（奥术之刃）（奥术守护者） | 奇械师（奥术师） 吟游诗人 牧师 德鲁伊 术士 邪术师 法师 | 野蛮人（狂野之魂） 战士（奥法骑士） 武僧（四象宗） 圣武士 游侠 游荡者（诡术师） |
| **Martial（近战）** 职业在 5 级获得额外攻击(Extra Attack)，并在 9 级获得精通额外攻击(Improved Extra Attack)（这不是第 3 次攻击，而是用一个动作替换额外攻击）；而 **Martial Casters（近战施法）** 只获得额外攻击。大多数会在 9 级获得钢铁施法(Steel Cast)。**Spellcasters（施法者）** 和 **Half Casters（半施法者）** 都会在 1 级获得戏法(Cantrip)。半施法者获得法术位的速度是施法者的一半。 |  |  |  |

## **奇械师(Artificer) \[[链接](<Class - Artificer.zh.md>)\]**

**奥术师(Arcanist)：** 擅长结合奥术与技术的专家。
**魔炮师(Artillerist)：** 魔炮师专精于向远处投射飞弹，并在战场上制造各种爆炸。
**战地匠师(Battle Synthetic)：** 战地匠师是防护他人与战场维修的专家。为协助工作，战地匠师会有一台自动机(Automaton)随行。
**掷弹兵(Grenadier)：** 你是投掷手雷、把东西炸上天的专家。
**附魔术匠(Infused Arcsmith)：** 经由魔法增强与磨砺，以释放其潜能；随着实验与羁绊进一步精炼作品，术匠的力量只会随时间增长。
**突击者(Striker)：** 战斗不只靠蛮力取胜，也需要战术。你的专长在于操控——通过基于实地、铅弹般的论证，策略性地滚雪球取得胜利。

## **野蛮人(Barbarian) \[[链接](<Class - Barbarian.zh.md>)\]**

**野兽之心(Beastheart)：** 你的狂暴引导图腾动物的力量。为每场战斗召唤合适的一种，直到你完全掌握它们的形态。
**狂战士(Berserker)：** 你的狂暴纯粹且不可阻挡。更快、更狠、更强地打击，直到无人幸存。
**巨人之血(Giant's Blood)：** 你的狂暴会让世界倒下。变得更大更强，像拍苍蝇一样把敌人拍飞。
**霜击者(Frostbreaker)：** 你的狂暴是一场暴雪，寒彻你周围的每个人。
**狂野之魂(Wild Soul)：** 你的狂暴唤醒了魔网(Weave)。你的法术与刀剑都会为你带来神秘祝福，并以奇异诅咒打击敌人。
**蔷薇哀歌(Rosemourn)：** 你的狂怒在无意识深处奔涌，深植于过往的伤痕之中。那过往的荆棘助你锻造出力量与韧性。

## **吟游诗人(Bard) \[[链接](<Class - Bard.zh.md>)\]**

**迷惑学院(College of Captivation)：** 你的音乐让盟友喘息恢复，同时把敌人的注意力吸引到你身上。
**逸闻学院(College of Lore)：** 法术会自然衔接进你的吟游表演，并且更难抵抗。
**死亡学院(College of Moriendi)：** 丧钟为你的逼近敲出节奏，命令坟墓动摇。你的歌是一曲野蛮的死灵术。
**剑刃学院(College of Steel)：** 以越来越多的攻击奏响渐强音，让敌人跟不上节拍。
**勇气学院(College of Valour)：** 支援型吟游诗人。激励你的盟友在战斗中达成更伟业绩，并为他们继续追寻更多任务注入活力。
**怀旧学院(College of Nostalgia)：** 音乐之中跳动着怀旧的脉动之心。而那份怀旧之中，力量通过一生的历练得以培育，以只有音乐才能传达的原始强度展现出来。

## **牧师(Cleric) \[[链接](<Class - Cleric.zh.md>)\]**

**死亡领域(Death Domain)：** 死灵主题牧师。你通过把神祇的瘟疫带给一切活物来侍奉你的神。
**锻造领域(Forge Domain)：** 你的信仰点燃神圣之火，以信念苍穹为焰，在神圣雄心中熔铸。
**生命领域(Life Domain)：** 直观的治疗者。你通过把神祇的治疗慈悲带给伤者与濒死者来侍奉你的神。
**风暴领域(Tempest Domain)：** 挥使风暴之力。以寒冷、闪电与雷鸣之怒斩倒你教会的敌人。
**战争领域(War Domain)：** 武斗型牧师。你通过向不信者挥剑来侍奉你的神，神圣之光在战斗中引导你的手。
**幻象领域(Illusory Domain)：** 你的信仰是遮蔽与隐秘。在阴影中锻造的秘密，被只有最虔诚追随者才能领悟的仪式所束缚。

## **德鲁伊(Druid) \[[链接](<Class - Druid.zh.md>)\]**

**元素结社(Circle of the Element)：** 掌控四大元素，每轮在季节间转换，并化身为致命的秘耳弥冬(Myrmidon)。
**大地结社(Circle of the Land)：** 用无尽的窒息藤蔓田野和一位林地朋友的帮助掌控战场。
**月亮结社(Circle of the Moon)：** 变形大师，能够在形态之间轻松切换，并以德鲁伊魔法强化打击。
**孢子结社(Circle of the Spores)：** 驾驭腐朽之力，以腐败对抗敌人，并灌注尸体使其为结社效力而起身。
**星辰结社(Circle of the Stars)：** 引导宇宙之力，使用星象奥秘从近处或远处治疗盟友或摧毁敌人。
**暗影结社(Circle of Shadows)：** 死亡是自然中最自然不过的事。于阴影之中，你以最真切的形式观照这一事实，并引导他人获得更深刻的理解。

## **战士(Fighter) \[[链接](<Class - Fighter.zh.md>)\]**

**魔射手(Arcane Archer)：** 拥有独特玩法的远程战士，使用魔法"戏法"箭矢。这些攻击总会命中，但不能重击。
**勇士(Champion)：** 终极坦克。站在威胁盟友者与盟友之间，让他们后悔必须正面面对你。
**龙骑兵(Dragoon)：** 你在战场上跃击与冲锋，谱成火焰与力场爆炸的交响。
**奥法骑士(Eldritch Knight)：** 带有邪术师风味的战士。你获得少量法术，并用魅力(Charisma)强化你的武器攻击。
**边境骑士(Frontier Knight)：** 你可以使用大量武器动作(Weapon Actions)，并在吸收强力魔法武器时学习新的武器动作。
**壁垒(Palisade)：** 使用你的盾牌猛击任何胆敢挑战你的人。

## **武僧(Monk) \[[链接](<Class - Monk.zh.md>)\]**

**四象宗(Way of the Arcane)：** 兼具法术和特殊戏法的多面武僧。
**醉拳宗(Way of the Drunken Fist)：** 喝醉，然后变强。
**散打宗(Way of the Open Hand)：** 专注徒手伤害。会获得大量攻击。
**暗影宗(Way of the Shadow Arts)：** 潜行型武僧，机动性强且善于欺敌。
**淬钢宗(Way of the Tempered Steel)：** 以武器为核心的武僧，使用一把绑定武士刀(Katana)。
**柔拳宗(Way of the Gentle Fist)：** 你引导之手提供抚慰。你周围的人沐浴在一种平静的团结感中，得享祝福。

## **圣武士(Paladin) \[[链接](<Class - Paladin.zh.md>)\]**

**古贤之誓(Oath of the Ancients)：** 支援型圣武士，专注 AOE 治疗。
**加冕凤凰之誓(Oath of the Crowned Phoenix)：** 高机动且坚韧的圣武士。你的标志能力允许你在火焰浪潮中传送穿梭战场。
**奉献之誓(Oath of Devotion)：** 多面圣武士，拥有进攻和防御增益(Buffs)。
**复仇之誓(Oath of Vengeance)：** 多面圣武士，专注进攻增益。
**破誓者(Oathbreaker)：** 黑暗骑士，唤起死者并支配生者。
**暴君(Tyrant)：** 通过恐惧，顺服得以保障。通过绝对权威，弱者被击碎，即使反抗者也学会其位置。

## **游侠(Ranger) \[[链接](<Class - Ranger.zh.md>)\]**

**驯兽师(Beast Master)：** 在你的动物伙伴体内培养力量，让它们凭借凶猛与狡黠支配战场。
**幽域追踪者(Gloom Stalker)：** 你致命的伏击会清除最重要的敌人。用他们无法闪避的精心打击命中他们，并让他们恐惧逃窜。
**猎人(Hunter)：** 没有猎物能甩开你。用远程和近战技巧的组合阻碍目标，并扫荡成群敌人。
**集群牧者(Swarmkeeper)：** 壮大你的虫群，并将其散布到友军与敌人之间，通过凶狠螫刺、干扰和舒缓花朵支援队伍。
**双牙(Twinfangs)：** 你身侧移动着第二道影子；沉默、耐心且致命。当你出手时，你的伙伴会回应。
**腐沼(Mire Mist)：** 于死水之中，腐朽扎下根须。在飘荡的瘴气与蔓延的腐蚀中，荒野慢慢吞噬所有侵入者。

## **游荡者(Rogue) \[[链接](<Class - Rogue.zh.md>)\]**

**诡术师(Arcane Trickster)：** 以致命精度挥使奥术魔法。
**刺客(Assassin)：** 你先发制人，对毫无防备的目标造成巨量伤害，然后在战斗中寻找破绽，取得更多干净利落的击杀。
**隐秘毒师(Hidden Toxicant)：** 你为攻击加入致命毒素，并消耗它们来施加各种减益(Debuffs)。
**花花公子(Swashbuckler)：** 大胆行事并从敌人手中夺取优势。你不只是自大，也确实有本事支撑这份自大。
**盗贼(Thief)：** 战场上的滑溜战士，你永远不会被钉足难行，袖子里也永远藏着惊喜。
**剧毒(Virulence)：** 一道伤口足矣。起初是擦伤，随着恶性的腐败在你受害者体内奔涌，很快溃烂成灾。

## **术士(Sorcerer) \[[链接](<Class - Sorcerer.zh.md>)\]**

**龙脉(Draconic Bloodline)：** 你可以像术士一样施法，但你也像巨龙一样战斗——刀刃与吐息都由你的元素之血强化。
**辉光绽放(Radiant Bloom)：** 你在用光耀爆炸(Radiant Explosions)和纯光光环(Aura of Pure Light)伤害敌人的同时治疗你的盟友。
**暗影行者(Shade Walker)：** 无论走到哪里，你都带来黑暗；你的暗影猎犬(Shadow Hounds)跟随左右，骚扰敌人并保护你免受伤害。
**风暴奔涌(Storm Surge)：** 你对风暴元素的掌握无与伦比。翱翔穿越战场，降下纯粹毁灭。
**狂野魔法(Wild Magic)：** 你的法术会被魔网(Weave)的任性善意回响。它们会为盟友带来恩惠，也会为敌人带来灾厄。
**狂乱冻原之魂(Soul of the Frienzied Tundra)：** 你的血脉中奔涌着无尽的寒冬。那些被你冰封之力触碰者，在冻原无情的寒风中陷入狂乱。

## **邪术师(Warlock) \[[链接](<Class - Warlock.zh.md>)\]**

**刃之魔契(Pact of the Blade)：** 将灵魂绑定到你最爱的武器上，在硫磺与火焰的疾风中切开你的敌人。
**链之魔契(Pact of the Chain)：** 将各种邪魔仆从(Fiendish Servants)拴于你的意志之下，它们会随每次升级变得更强。
**半影魔契(Pact of Penumbra)：** 释放神圣与亵渎的不稳定狂怒，在敌人之间连锁爆破、治疗盟友，并从刚死去者身上升起幽影(Spectres)。
**原初魔契(Pact of Primordial)：** 你通过采用原初恶魔(Primordial Demon)的形态来增强你的施法能力。
**书之魔契(Pact of the Tome)：** 成为魔能爆(Eldritch Blast)无可匹敌的大师，按你的意愿重塑它，并腐蚀任何被你盯上的生物的意志。
**断绝之契(Pact of Severance)：** 你与栖于帷幕彼岸的力量做了交易。通过舍弃血肉与确定性，你行走在生与死的边界。

## **法师(Wizard) \[[链接](<Class - Wizard.zh.md>)\]**

**奥术之刃(Arcblade)：** 机动型法术剑士，将奥术编织进刀刃，足以切开最顽强的防御。
**奥术守护者(Arcane Warden)：** 将武技与奥术威能融合，并以魔网(Weave)的守护披覆自身。
**塑能学派(Evoker)：** 进攻魔法大师。你的法术更准确、绝不会命中盟友，并且比任何其他法师施放得更频繁。
**辉光汇流(Luminal Confluence)：** 以元素之力强化你的法术和戏法。
**死灵学派(Necromancer)：** 你造成的每处伤口都携带亡灵之咒。吸取受害者生命，并将他们复生为僵尸仆从(Zombie Minions)。
**元素使(Elementalist)：** 元素响应你的召唤，如同忠实的伙伴。无论是火焰、风暴、岩石还是潮汐，每一种都成为你奥术掌握的延伸。

## **1.4 社区资源(Community Resources)**

**构筑(BUILDS)**
查看 [**Discord**](https://discord.gg/9rez7RftbP)，获取大量最新构筑！
**指南(GUIDES)**
查看 [**Discord**](https://discord.gg/9rez7RftbP)，获取大量最新指南！

# **2. Mod 兼容性** {#2-mod-compatibility}

---

首先，请确保你已安装 [**Script Extender**](https://github.com/Norbyte/bg3se) 和 [**Mod Configuration Menu**](https://www.nexusmods.com/baldursgate3/mods/9162)——这是本模组唯一的（软性）需求。同时请确保你已在 [the Homebrew](https://www.nexusmods.com/baldursgate3/mods/9052?tab=description) 下载页面安装 **Localization Fixer**。

这是一个**完整**玩法大修（可以类比 Skyrim 的 Requiem）。因此，与其他触及相同系统的模组兼容会很棘手。**经验法则是，大多数添加或修改职业、种族、NPC 或法术的模组都不兼容。** 它们也许能运行，但总会以某种方式影响 Homebrew 的平衡性与一致性。请查看我们的 [**Discord**](https://discord.gg/9rez7RftbP)，获取热门模组的兼容补丁。

**我也强烈建议不要使用其他提升难度的模组（如 Combat Extender 或 Tactician Plus）**，即使你是硬核玩家。本大修很*难*。如果你是老玩家，可以调整 MCM 滑块和/或使用"Less exp"附加组件，它会将经验减少约 +-25%。

[UnlockLevelCurve](https://www.nexusmods.com/baldursgate3/mods/377) 不被"支持"，因为 HaVeNII7 没有添加任何 12 级之后的能力。不过如果你真的想用，仍然可以使用它并正常多职业(Multiclass)。平衡显然会受到影响。**影响升级曲线的模组则 100% 兼容**（我个人使用 [Custom XP](https://www.nexusmods.com/baldursgate3/mods/1602) 将 XP 降低 35%），只要你不使用可选 XP 附加组件。

请注意，许多模组已经被此大修整合（并修改），因此**不应**与 Homebrew 一起安装：[SNEKUI](https://www.nexusmods.com/baldursgate3/mods/8973)、[More Battle Master Maneuvers](https://www.nexusmods.com/baldursgate3/mods/3387?_gl=1*mmq7w8*_ga*NDg3NDI3NzIuMTcwMTc0MzY1MQ..*_ga_N0TELNQ37M*MTcxNDMwOTU1NS40MTYuMS4xNzE0MzEwNzIzLjAuMC4w)***、*** [Metamagic Extended](https://www.nexusmods.com/baldursgate3/mods/405?_gl=1*1jhbyov*_ga*NDg3NDI3NzIuMTcwMTc0MzY1MQ..*_ga_N0TELNQ37M*MTcxNDMwOTU1NS40MTYuMS4xNzE0MzEwNzIxLjAuMC4w)***、*** [Metamagic Enhanced](https://www.nexusmods.com/baldursgate3/mods/9543)、[Secret Scrolls](https://www.nexusmods.com/baldursgate3/mods/416)、[Secret Scrolls for 5e Spells](https://www.nexusmods.com/baldursgate3/mods/2145)***、*** [Discordant Instruments](https://www.nexusmods.com/baldursgate3/mods/9119) 和 [5e Spells](https://www.nexusmods.com/baldursgate3/mods/125)***。*** 安装 Homebrew 前，请务必**卸载这些模组**。

**添加新物品的模组兼容**，但它们**需要补丁**，否则不会有任何同调(Attunement)消耗。

**绝大多数其他模组（外观模组、界面和 UI 模组等）100% 兼容。你也可以查看这篇帖子：** [兼容模组](https://www.reddit.com/r/BG3Homebrew/comments/1imvu7r/mods_which_are_developed_for_or_adjusted_to_home/)

# **3. 通用建议(General Advice)** {#3-general-advice}

---

* 忘掉你对 BG3 或 D&D 5e 的大部分认知。你需要重新学习大量机制。Homebrew 绝对经过平衡（并且仍在通过定期更新持续平衡），但它的平衡方式与原版(Vanilla)非常不同。

* 请务必按自己的喜好在 MCM 菜单中调整难度！没有人会评判你。

* 你的原版构筑(Vanilla Builds)仍然可以运作，但可能需要（大量）调整。坦克和和治疗不仅可行，而且非常强。专职治疗者可以治疗量超过受到的伤害，坦克可以嘲讽并吸引注意力。支援构筑非常有效。

* 如果你想要一些创建自己构筑的提示，可以查看这篇 [指南](https://www.reddit.com/r/BG3Homebrew/comments/1isgd25/how_to_create_your_own_build_in_homebrew_indepth/)。经验法则是，控制(Control)永远好用。

* 不要被施法职业 1 级时看到的法术数量压倒；你从一开始就能访问所有法术。幸运的是，它们都以相同方式成长，所以你可以直接选择自己偏好的类型和效果，不必担心错过强度。没有错误的法术选择：它们都填补独特的定位。

* 与原版相比，你有更多附赠动作(Bonus Actions)和反应(Reactions)选项。尽量每回合都利用全部三类动作。如果某个角色并不总是有东西可用他的 BA/反应去做，给他一面盾牌——它会同时提供两者——或者查看被动/专长。

* 经验法则是，**敌人会获得与玩家相同的被动(Passives)（2、6、10 级）和专长(Feats)（4、8、12 级）。** 检查敌人至关重要，尤其是你游玩荣誉模式(Honor Mode)时。如果你面对法师，请准备应对*心灵遥拉(Telekinetic Pull)*。如果你面对游侠，他们会召唤非常强力的伙伴。某个特定专长可能让 Boss 非常难以击败。

* **敌人身上的职业被动、专长和子职业是随机的**，不会在每次游玩中都相同。

* 本模组一开始可能有挑战性，但随着你学会那些酷炫连招和协同，会给予回报。每次升级时你都会感到显著的强度跃升(Power Spike)。不过，也请准备好面对第 1、2、3 章中一些非常艰难的战斗。

* **除非 HaVeNII7 说明可以安全这么做，否则绝不要在存档中途更新。通常：新补丁，新游戏。**

# **4. 关于难度的一点说明(A Word On Difficulty)** {#4-a-word-on-difficulty}

---

你可以通过游戏内集成的 MCM 菜单，以及降低经验获取的可选附加组件，自定义 Homebrew 难度。

**推荐难度是战术家(Tactician)或荣誉模式(Honor Mode)，使用 4 人队伍，并按你选择的 MCM 选项进行调整。**

⭐⭐**橙色：** 中等难度提升
⭐⭐⭐**红色：** 大幅难度提升

* **⭐⭐MCM - HP：** Easy（简单）*真的*很简单。**Normal（普通）是面向普通用户的预期体验。** 再往上会给 NPC 添加越来越多 HP。Nightmare（噩梦）面向 5 人以上队伍。

* **⭐⭐MCM - Stats（属性）：** 将敌人的 AC、攻击掷骰、豁免检定和法术豁免难度等级(Spell Save DC)提高等同于其熟练加值的数值。如果你觉得第 1 章之后 NPC 不够有挑战性，这是让他们成长的一种好方法。

* **⭐⭐⭐更高难度附加组件 - Slower Level Curve（放缓升级曲线）：** 你需要约多 30% 经验才能升级。你仍会在第 3 章达到满级，只是更晚。推荐给完美主义玩家。这会让前期和中期游戏困难得多。

* **⭐⭐⭐MCM - Resources（资源）：** 你可以为 NPC 添加一个额外动作、附赠动作和反应。这会以巨大的方式影响动作经济(Action Economy)，且**不推荐新玩家使用。**

**不建议在战斗中移动 HP 滑块，因为它会把每个 NPC 的生命值重置为满值！但你可以在游戏中途安全地修改难度。**

⭐⭐⭐⭐⭐**最后一个难度（神话难度(Mythic difficulty)）荒谬地困难，面向挑战跑团(Challenge Runs)。改动没有文档记录，也永远不会有。你会累积永久减益。**

**\-\> 它无论如何都不平衡。**

**\-\> 你本来就不该赢。**

**我们不建议。**

**![][image1]**

**如果你迷路了，请务必查看我们的 [Discord](https://discord.gg/9rez7RftbP)。我们的社区总是乐于帮助！**

在我们的 Discord 中，你还会找到大量社区附加组件，用来进一步自定义你的 Homebrew 体验（新子职业、热门模组兼容补丁等）。

# **5. 以太悬置详解(Aether Suspension Explained)** {#5-aether-suspension-explained}

---

现在，每个角色默认都会有两个可以开关的被动：以太悬置(Aether Suspension)，以及以太悬置：背水一战(Aether Suspension: Final Stand)。

在任意角色上开启以太悬置后，当战斗开始时（或如果迟到加入，则在其第一个回合时），该角色会立即消失。你将无法行动、受到伤害，AI 不会以你为目标，等等。战斗结束后，或战斗遭遇中只剩下带有以太悬置的角色时，效果会消失。如果唯一还活着的角色都是带有以太悬置者，则会游戏结束(Game Over)。

开启以太悬置：背水一战后，与通常变体一样，角色会在战斗开始时消失。不过，背水一战的区别在于，如果你的其余队伍在战斗中倒下，这些角色实际上会重新加入战斗。本质上，此被动允许你带来多"波"队员，而不会在该战斗中拥有巨大人数/动作经济优势。如果某个角色在迟到加入战斗时开启了这两个被动之一，则会在轮到其回合时消失。

逃离战斗时，所有处于标准以太悬置效果下的角色都会获得一个新状态："被遗弃(Left for Dead)"。他们会立即失去以太悬置效果，并有三回合时间解决其战斗遭遇，无论是通过获胜还是逃跑。如果他们未能在三回合内做到，就会立即死亡。选择逃离战斗遭遇现在可能带来一些实际风险。

你可以按自己认为合适的任何方式组合使用它们，来形成你的队伍构成。想跑双人队伍，再带三人后备小队？可以。四人队伍加两人后备？当然可以。

**当然，如果你不想使用这些被动，也可以直接把它们从快捷栏移除并完全忽略。** 它只是让使用更大队伍规模的玩家能够维持更平衡的战斗，同时一次看到更多剧情。

与 Sit This One Out 2 的所有兼容性都保留，并且所有与 Sit This One Out 2 兼容的基于光环(Aura)的效果，也会与以太悬置一起工作。

请注意，如果你计划使用这个机制，你可能仍然需要一个队伍人数上限移除模组(Party Limit Remover Mod)。

---

# **后记(Afterword)**

BG3 Homebrew Mod 的文档由其玩家社区创建和维护。这是许多人持续劳动的成果，他们投入时间与精力，确保这个极其扎实的模组能够被理解，并能顺利上手。

如果你发现任何错误、不一致或缺失信息，请不要犹豫，在 [**Discord**](https://discord.gg/9rez7RftbP) 告诉我们！这些文档只有准确时才有价值。

[image1]: <data:image/png;base64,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>
