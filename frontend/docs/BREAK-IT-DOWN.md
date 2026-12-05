# Break it down, and Search: design brief

Two features for the Plainsight dashboard. Search is for everyone. Break it down is the reading aid built for dyslexic readers, though anyone can use it.

## What we took from the Ayoa video, and what we left

Ayoa turns an essay into a radial mind map. Its useful idea is **chunking**: one idea in the middle, a few parts around it, and a mode that fades everything except the part you are looking at. We kept that idea.

We did not copy the radial layout or the short noun labels. In our first try ("See it as a map"), the branches said things like "Counted: Coins worth over $5 million", which do not explain anything on their own. A dyslexic reader had to work out what each fragment meant and which way to read.

## The method, and why

| Choice | Why | Source |
| --- | --- | --- |
| A **tree that reads left to right**, not a radial map | In tests of tree diagrams, indented lists and nested brackets, readers were most accurate with trees. A tree also keeps one reading direction. A radial map sends the eye in every direction. | [Springer, hierarchy formats](https://rd.springer.com/chapter/10.1007/978-3-319-42333-3_23) |
| **Graphic organiser** structure: main idea, then questions, then answers, then evidence | A meta-analysis found graphic organisers help reading comprehension for students with learning disabilities. Cognitive maps showed the biggest effect. The benefit is strongest when the organiser matches the text. | [ASHA evidence map](https://apps.asha.org/EvidenceMaps/Articles/ArticleSummary/2adb162a-fdaf-4f8e-8c09-9f9839b6600b) |
| **Branches are questions** a newcomer would ask, such as "What moved the most?" | Question headings have helped less able readers in studies. US health-literacy guidance recommends them. | [HHS Health Literacy Online](https://odphp.health.gov/healthliteracyonline/2016/display/section-3-2/) |
| **Answers are full, short sentences** with the number in bold | Fragments make the reader do the joining up. One idea per sentence. | [W3C COGA](https://www.w3.org/TR/coga-usable/) |
| **3 or 4 questions, evidence only on tap** (progressive disclosure) | People with weak working memory may hold only 1 to 3 items at once. Show only what is needed, then let them ask for more. | [W3C COGA intro](https://www.w3.org/TR/coga-usable/introduction.html), [IxDF](https://ixdf.org/encyclopedia/progressive_disclosure.html) |
| **Follow one question**: the chosen path stays bright and the rest fade | This is Ayoa's Auto-Focus idea, used to cut distraction. | Ayoa demo |
| **Read it to me** on every branch | Text-to-speech improved reading comprehension for students with reading disabilities (d = 0.35, 22 studies). | [Wood et al. 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC5494021) |
| **Jargon gets its own "What this word means" branch** | Explain words where they appear, instead of sending people to a glossary. | W3C COGA |
| Icons **with** words, never instead of them, and up or down always written | Colour and icons alone are easy to miss. | BDA style guide |

## Search

| Choice | Why | Source |
| --- | --- | --- |
| **Suggestions appear as you type**, with no need to press Enter | Dyslexic searchers made more spelling mistakes, and the authors concluded that wider use of autocomplete would have cut them. | [Berget and Sandnes 2016](https://econpapers.repec.org/RePEc:bla:jinfst:v:67:y:2016:i:10:p:2320-2328) |
| **Forgives spelling** ("bonkk", "pengu", "graduatd") and says "Showing results for …" | A search system that is strict about spelling hurt dyslexic users. The effect disappeared in a more forgiving system. | [Berget and Sandnes 2015](https://informationr.net/ir/20-4/paper689.html) |
| Finds **coins, pages and words**, so "market cap" explains "total value" | People search with the words they have heard elsewhere. | |
| Each coin result shows its **price and today's move in words**, so the answer is often in the list itself | It saves a click and a page of reading. | |

## Levels in Break it down

1. **Main point**: the page's headline as one sentence.
2. **Questions**: 3 or 4, each with an icon.
3. **Answers**: one sentence each, always visible.
4. **Evidence**: coins, numbers, what a word means and where to see more. Shown when you follow a question.

On wide screens the tree grows left to right. On phones and tablets it becomes an indented outline, opened one question at a time.
