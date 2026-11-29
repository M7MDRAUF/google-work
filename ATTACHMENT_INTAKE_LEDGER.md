# ATTACHMENT_INTAKE_LEDGER.md

Authoritative machine-reconciled intake of all user-provided attachments.

## 1. Attachment Hashes & Reconciliation Summary

| Attachment | SHA-256 | Raw Lines | Extracted Items | Omissions |
| :--- | :--- | ---: | ---: | ---: |
| `jobs_name_978c1a33.txt` | `978c1a33c780e5fdb291746321f757216c50cbfb94114d6d3af38d9978eb0cf3` | 105 | 82 titles + 4 search directives | 0 |
| `attachment_0a099647.txt` | `0a0996478bba20537dc92a559e068f9e34a406b45c53f2929fe21f3a63bb2dfd` | 395 | 366 unique entries (29 intra-file duplicates) | 0 |
| `claude_code_job_discovery_master_prompt_v2_transit_scope_a3f2a71b.md` | `a3f2a71b06ba169c6396902b87a3cb7a2d4048473263e4a241c3d1939ba2eb4b` | 931 | Authoritative spec + Link 1/2 corridor seeds | 0 |
| `Paste_November_29__2026_-_12_11PM_3cc5c814` | `3cc5c81458358c5cc2b20c48493fca3f2671c579aa65e8ecd9a4a9bbf0a4322b` | 2523 | Plain-text mirror of Master Prompt | 0 |

## 2. Omissions Report

- **Omissions count**: `0`
- Every line in `jobs_name_978c1a33.txt` (lines 1–105) and `attachment_0a099647.txt` (lines 1–395) is accounted for below and persisted into `config/intake-config.json`.

## 3. Job Titles Intake Ledger (`jobs_name_978c1a33.txt` — All 82 Entries)

| ID | Line | Section | Raw Job Title | Normalized Title | Variants Generated | Abbreviations | Ambiguity | Disposition |
| :--- | ---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TITLE-001 | 2 | 1. New Grad variants | `Software Engineer - New Grad` | `software engineer new grad` | Software Engineer - New Grad; Software Engineer  –  New Grad; Software Engineer   New Grad | SWE | none | accepted |
| TITLE-002 | 3 | 1. New Grad variants | `Software Engineer – New Grad (en dash; some search engines treat it differently from “-”)` | `software engineer new grad` | Software Engineer – New Grad; Software Engineer - New Grad | SWE | inline_parenthetical_note | accepted |
| TITLE-003 | 4 | 1. New Grad variants | `Software Engineer, New Grad` | `software engineer new grad` | Software Engineer, New Grad | SWE | none | accepted |
| TITLE-004 | 5 | 1. New Grad variants | `Software Engineer (New Grad)` | `software engineer new grad` | Software Engineer (New Grad) | SWE | none | accepted |
| TITLE-005 | 6 | 1. New Grad variants | `Software Engineer: New Grad` | `software engineer new grad` | Software Engineer: New Grad | SWE | none | accepted |
| TITLE-006 | 7 | 1. New Grad variants | `Software Engineer | New Grad` | `software engineer new grad` | Software Engineer | New Grad | SWE | none | accepted |
| TITLE-007 | 8 | 1. New Grad variants | `New Grad Software Engineer` | `new grad software engineer` | New Grad Software Engineer | SWE | none | accepted |
| TITLE-008 | 9 | 1. New Grad variants | `Software Engineer - New Graduate` | `software engineer new graduate` | Software Engineer - New Graduate; Software Engineer  –  New Graduate; Software Engineer   New Graduate | SWE | none | accepted |
| TITLE-009 | 10 | 1. New Grad variants | `Software Engineer, New Graduate` | `software engineer new graduate` | Software Engineer, New Graduate | SWE | none | accepted |
| TITLE-010 | 11 | 1. New Grad variants | `New Graduate Software Engineer` | `new graduate software engineer` | New Graduate Software Engineer | SWE | none | accepted |
| TITLE-011 | 12 | 1. New Grad variants | `Software Engineer - New Grad 2027` | `software engineer new grad 2027` | Software Engineer - New Grad 2027; Software Engineer  –  New Grad 2027; Software Engineer   New Grad 2027 | SWE | none | accepted |
| TITLE-012 | 13 | 1. New Grad variants | `Software Engineer, New Grad (2027 Start)` | `software engineer new grad 2027 start` | Software Engineer, New Grad (2027 Start) | SWE | none | accepted |
| TITLE-013 | 14 | 1. New Grad variants | `Software Engineer - New Grad (Master’s / MS)` | `software engineer new grad master s / ms` | Software Engineer - New Grad (Master’s; Software Engineer  –  New Grad (Master’s; Software Engineer   New Grad (Master’s; MS) | SWE | compound_slash | accepted |
| TITLE-014 | 15 | 1. New Grad variants | `Software Engineer - New Grad (BS/MS)` | `software engineer new grad bs/ms` | Software Engineer - New Grad (BS/MS); Software Engineer  –  New Grad (BS/MS); Software Engineer   New Grad (BS/MS) | SWE | none | accepted |
| TITLE-015 | 17 | 2. University / early-career wording | `Software Engineer - University Graduate` | `software engineer university graduate` | Software Engineer - University Graduate; Software Engineer  –  University Graduate; Software Engineer   University Graduate | SWE | none | accepted |
| TITLE-016 | 18 | 2. University / early-career wording | `Software Engineer, University Grad` | `software engineer university grad` | Software Engineer, University Grad | SWE | none | accepted |
| TITLE-017 | 19 | 2. University / early-career wording | `University Graduate Software Engineer` | `university graduate software engineer` | University Graduate Software Engineer | SWE | none | accepted |
| TITLE-018 | 20 | 2. University / early-career wording | `Software Engineer - Recent Graduate` | `software engineer recent graduate` | Software Engineer - Recent Graduate; Software Engineer  –  Recent Graduate; Software Engineer   Recent Graduate | SWE | none | accepted |
| TITLE-019 | 21 | 2. University / early-career wording | `Software Engineer - Recent College Graduate (RCG)` | `software engineer recent college graduate rcg` | Software Engineer - Recent College Graduate (RCG); Software Engineer  –  Recent College Graduate (RCG); Software Engineer   Recent College Graduate (RCG) | SWE, RCG | none | accepted |
| TITLE-020 | 22 | 2. University / early-career wording | `Software Engineer - Early Career` | `software engineer early career` | Software Engineer - Early Career; Software Engineer  –  Early Career; Software Engineer   Early Career | SWE | none | accepted |
| TITLE-021 | 23 | 2. University / early-career wording | `Software Engineer, Early Career` | `software engineer early career` | Software Engineer, Early Career | SWE | none | accepted |
| TITLE-022 | 24 | 2. University / early-career wording | `Early Career Software Engineer` | `early career software engineer` | Early Career Software Engineer | SWE | none | accepted |
| TITLE-023 | 25 | 2. University / early-career wording | `Software Engineer - Entry Level` | `software engineer entry level` | Software Engineer - Entry Level; Software Engineer  –  Entry Level; Software Engineer   Entry Level; Software Engineer - Entry-Level | SWE | none | accepted |
| TITLE-024 | 26 | 2. University / early-career wording | `Entry-Level Software Engineer` | `entry level software engineer` | Entry-Level Software Engineer; Entry Level Software Engineer | SWE | none | accepted |
| TITLE-025 | 27 | 2. University / early-career wording | `Entry Level Software Developer` | `entry level software developer` | Entry Level Software Developer; Entry-Level Software Developer | - | none | accepted |
| TITLE-026 | 28 | 2. University / early-career wording | `Software Engineer - Class of 2026` | `software engineer class of 2026` | Software Engineer - Class of 2026; Software Engineer  –  Class of 2026; Software Engineer   Class of 2026 | SWE | none | accepted |
| TITLE-027 | 29 | 2. University / early-career wording | `Software Engineer - Class of 2027` | `software engineer class of 2027` | Software Engineer - Class of 2027; Software Engineer  –  Class of 2027; Software Engineer   Class of 2027 | SWE | none | accepted |
| TITLE-028 | 30 | 2. University / early-career wording | `Graduate Software Engineer` | `graduate software engineer` | Graduate Software Engineer | SWE | none | accepted |
| TITLE-029 | 31 | 2. University / early-career wording | `Software Engineer - Campus Hire` | `software engineer campus hire` | Software Engineer - Campus Hire; Software Engineer  –  Campus Hire; Software Engineer   Campus Hire | SWE | none | accepted |
| TITLE-030 | 32 | 2. University / early-career wording | `Software Engineer - University Programs` | `software engineer university programs` | Software Engineer - University Programs; Software Engineer  –  University Programs; Software Engineer   University Programs | SWE | none | accepted |
| TITLE-031 | 34 | 3. Level-based titles | `Software Engineer I` | `software engineer i` | Software Engineer I; Software Engineer 1; Software Engineer-1; Software Engineer Level 1; Software Engineer Level I | SWE | none | accepted |
| TITLE-032 | 35 | 3. Level-based titles | `Software Engineer 1` | `software engineer 1` | Software Engineer 1; Software Engineer I; Software Engineer-1 | SWE | none | accepted |
| TITLE-033 | 36 | 3. Level-based titles | `Software Engineer - Level I` | `software engineer level i` | Software Engineer - Level I; Software Engineer  –  Level I; Software Engineer   Level I; Software Engineer - Level 1; Software Engineer - Level-1 (+2) | SWE | none | accepted |
| TITLE-034 | 37 | 3. Level-based titles | `SWE I` | `swe i` | SWE I; SWE 1; SWE-1; SWE Level 1; SWE Level I | SWE | none | accepted |
| TITLE-035 | 38 | 3. Level-based titles | `Software Development Engineer I` | `software development engineer i` | Software Development Engineer I; Software Development Engineer 1; Software Development Engineer-1; Software Development Engineer Level 1; Software Development Engineer Level I | SDE | none | accepted |
| TITLE-036 | 39 | 3. Level-based titles | `SDE I / SDE 1 / SDE-1` | `sde i / sde 1 / sde 1` | SDE I; SDE 1; SDE-1; SDE Level 1; SDE Level I | SDE | compound_slash | accepted |
| TITLE-037 | 40 | 3. Level-based titles | `Software Developer I` | `software developer i` | Software Developer I; Software Developer 1; Software Developer-1; Software Developer Level 1; Software Developer Level I | - | none | accepted |
| TITLE-038 | 41 | 3. Level-based titles | `Software Engineer L1` | `software engineer l1` | Software Engineer L1 | SWE | none | accepted |
| TITLE-039 | 42 | 3. Level-based titles | `Software Engineer (Level 1)` | `software engineer level 1` | Software Engineer (Level 1) | SWE | none | accepted |
| TITLE-040 | 43 | 3. Level-based titles | `Member of Technical Staff I / MTS 1` | `member of technical staff i / mts 1` | Member of Technical Staff I; Member of Technical Staff 1; Member of Technical Staff-1; Member of Technical Staff Level 1; Member of Technical Staff Level I (+3) | MTS | compound_slash | accepted |
| TITLE-041 | 44 | 3. Level-based titles | `Associate Member of Technical Staff` | `associate member of technical staff` | Associate Member of Technical Staff | - | none | accepted |
| TITLE-042 | 45 | 3. Level-based titles | `Engineer I - Software` | `engineer i software` | Engineer I - Software; Engineer I  –  Software; Engineer I   Software | - | none | accepted |
| TITLE-043 | 47 | 4. Junior and Associate titles | `Junior Software Engineer` | `junior software engineer` | Junior Software Engineer; Jr. Software Engineer; Jr Software Engineer | SWE | none | accepted |
| TITLE-044 | 48 | 4. Junior and Associate titles | `Jr. Software Engineer` | `jr software engineer` | Jr. Software Engineer; Junior. Software Engineer | SWE, Jr | none | accepted |
| TITLE-045 | 49 | 4. Junior and Associate titles | `Jr Software Developer` | `jr software developer` | Jr Software Developer; Jr. Software Developer; Junior Software Developer | Jr | none | accepted |
| TITLE-046 | 50 | 4. Junior and Associate titles | `Junior Software Developer` | `junior software developer` | Junior Software Developer; Jr. Software Developer; Jr Software Developer | - | none | accepted |
| TITLE-047 | 51 | 4. Junior and Associate titles | `Associate Software Engineer` | `associate software engineer` | Associate Software Engineer | SWE | none | accepted |
| TITLE-048 | 52 | 4. Junior and Associate titles | `Associate Software Developer` | `associate software developer` | Associate Software Developer | - | none | accepted |
| TITLE-049 | 53 | 4. Junior and Associate titles | `Software Engineer - Associate` | `software engineer associate` | Software Engineer - Associate; Software Engineer  –  Associate; Software Engineer   Associate | SWE | none | accepted |
| TITLE-050 | 54 | 4. Junior and Associate titles | `Associate Engineer - Software` | `associate engineer software` | Associate Engineer - Software; Associate Engineer  –  Software; Associate Engineer   Software | - | none | accepted |
| TITLE-051 | 56 | 5. Full-stack titles | `Full Stack Engineer - New Grad` | `full stack engineer new grad` | Full Stack Engineer - New Grad; Full Stack Engineer  –  New Grad; Full Stack Engineer   New Grad; Full-Stack Engineer - New Grad; Fullstack Engineer - New Grad | - | none | accepted |
| TITLE-052 | 57 | 5. Full-stack titles | `Full-Stack Engineer, New Grad` | `full stack engineer new grad` | Full-Stack Engineer, New Grad; Full Stack Engineer, New Grad; Fullstack Engineer, New Grad | - | none | accepted |
| TITLE-053 | 58 | 5. Full-stack titles | `Full Stack Software Engineer (New Grad)` | `full stack software engineer new grad` | Full Stack Software Engineer (New Grad); Full-Stack Software Engineer (New Grad); Fullstack Software Engineer (New Grad) | SWE | none | accepted |
| TITLE-054 | 59 | 5. Full-stack titles | `New Grad Full Stack Engineer` | `new grad full stack engineer` | New Grad Full Stack Engineer; New Grad Full-Stack Engineer; New Grad Fullstack Engineer | - | none | accepted |
| TITLE-055 | 60 | 5. Full-stack titles | `Junior Full Stack Developer` | `junior full stack developer` | Junior Full Stack Developer; Junior Full-Stack Developer; Junior Fullstack Developer; Jr. Full Stack Developer; Jr Full Stack Developer | - | none | accepted |
| TITLE-056 | 61 | 5. Full-stack titles | `Junior Full-Stack Developer` | `junior full stack developer` | Junior Full-Stack Developer; Junior Full Stack Developer; Junior Fullstack Developer; Jr. Full-Stack Developer; Jr Full-Stack Developer | - | none | accepted |
| TITLE-057 | 62 | 5. Full-stack titles | `Jr. Full Stack Engineer` | `jr full stack engineer` | Jr. Full Stack Engineer; Jr. Full-Stack Engineer; Jr. Fullstack Engineer; Junior. Full Stack Engineer | Jr | none | accepted |
| TITLE-058 | 63 | 5. Full-stack titles | `Entry Level Full Stack Developer` | `entry level full stack developer` | Entry Level Full Stack Developer; Entry Level Full-Stack Developer; Entry Level Fullstack Developer; Entry-Level Full Stack Developer | - | none | accepted |
| TITLE-059 | 64 | 5. Full-stack titles | `Associate Full Stack Engineer` | `associate full stack engineer` | Associate Full Stack Engineer; Associate Full-Stack Engineer; Associate Fullstack Engineer | - | none | accepted |
| TITLE-060 | 65 | 5. Full-stack titles | `Full Stack Developer I` | `full stack developer i` | Full Stack Developer I; Full-Stack Developer I; Fullstack Developer I; Full Stack Developer 1; Full Stack Developer-1 (+2) | - | none | accepted |
| TITLE-061 | 66 | 5. Full-stack titles | `Full Stack Engineer I` | `full stack engineer i` | Full Stack Engineer I; Full-Stack Engineer I; Fullstack Engineer I; Full Stack Engineer 1; Full Stack Engineer-1 (+2) | - | none | accepted |
| TITLE-062 | 67 | 5. Full-stack titles | `Software Engineer - Full Stack (Entry Level)` | `software engineer full stack entry level` | Software Engineer - Full Stack (Entry Level); Software Engineer  –  Full Stack (Entry Level); Software Engineer   Full Stack (Entry Level); Software Engineer - Full-Stack (Entry Level); Software Engineer - Fullstack (Entry Level) (+1) | SWE | none | accepted |
| TITLE-063 | 68 | 5. Full-stack titles | `Software Engineer I, Full Stack` | `software engineer i full stack` | Software Engineer I, Full Stack; Software Engineer I, Full-Stack; Software Engineer I, Fullstack | SWE | none | accepted |
| TITLE-064 | 69 | 5. Full-stack titles | `Software Engineer, Full-Stack - Early Career` | `software engineer full stack early career` | Software Engineer, Full-Stack - Early Career; Software Engineer, Full – Stack  –  Early Career; Software Engineer, Full Stack   Early Career; Software Engineer, Full Stack - Early Career; Software Engineer, Fullstack - Early Career | SWE | none | accepted |
| TITLE-065 | 70 | 5. Full-stack titles | `Fullstack Developer (Junior), written as one word` | `fullstack developer junior` | Fullstack Developer (Junior); Full Stack Developer (Junior); Full-Stack Developer (Junior); Fullstack Developer (Jr.); Fullstack Developer (Jr) | - | inline_parenthetical_note | accepted |
| TITLE-066 | 71 | 5. Full-stack titles | `Full Stack Web Developer - Entry Level` | `full stack web developer entry level` | Full Stack Web Developer - Entry Level; Full Stack Web Developer  –  Entry Level; Full Stack Web Developer   Entry Level; Full-Stack Web Developer - Entry Level; Fullstack Web Developer - Entry Level (+1) | - | none | accepted |
| TITLE-067 | 72 | 5. Full-stack titles | `Software Engineer - Web (New Grad)` | `software engineer web new grad` | Software Engineer - Web (New Grad); Software Engineer  –  Web (New Grad); Software Engineer   Web (New Grad) | SWE | none | accepted |
| TITLE-068 | 74 | 6. Related titles that are often the same job | `Application Developer I` | `application developer i` | Application Developer I; Application Developer 1; Application Developer-1; Application Developer Level 1; Application Developer Level I | - | none | accepted |
| TITLE-069 | 75 | 6. Related titles that are often the same job | `Associate Application Developer` | `associate application developer` | Associate Application Developer | - | none | accepted |
| TITLE-070 | 76 | 6. Related titles that are often the same job | `Web Developer I` | `web developer i` | Web Developer I; Web Developer 1; Web Developer-1; Web Developer Level 1; Web Developer Level I | - | none | accepted |
| TITLE-071 | 77 | 6. Related titles that are often the same job | `Junior Web Developer` | `junior web developer` | Junior Web Developer; Jr. Web Developer; Jr Web Developer | - | none | accepted |
| TITLE-072 | 78 | 6. Related titles that are often the same job | `Programmer Analyst` | `programmer analyst` | Programmer Analyst | - | none | accepted |
| TITLE-073 | 79 | 6. Related titles that are often the same job | `Technology Analyst (common at banks)` | `technology analyst` | Technology Analyst | - | inline_parenthetical_note | accepted |
| TITLE-074 | 80 | 6. Related titles that are often the same job | `Software Engineer Analyst` | `software engineer analyst` | Software Engineer Analyst | SWE | none | accepted |
| TITLE-075 | 81 | 6. Related titles that are often the same job | `Engineering Analyst - Software` | `engineering analyst software` | Engineering Analyst - Software; Engineering Analyst  –  Software; Engineering Analyst   Software | - | none | accepted |
| TITLE-076 | 82 | 6. Related titles that are often the same job | `Software Engineer - Rotational Program` | `software engineer rotational program` | Software Engineer - Rotational Program; Software Engineer  –  Rotational Program; Software Engineer   Rotational Program | SWE | none | accepted |
| TITLE-077 | 83 | 6. Related titles that are often the same job | `Technology Development Program (TDP)` | `technology development program tdp` | Technology Development Program (TDP) | TDP | none | accepted |
| TITLE-078 | 84 | 6. Related titles that are often the same job | `Software Engineer Apprentice / Residency` | `software engineer apprentice / residency` | Software Engineer Apprentice; Residency | SWE | compound_slash | accepted |
| TITLE-079 | 85 | 6. Related titles that are often the same job | `Backend Engineer - New Grad` | `backend engineer new grad` | Backend Engineer - New Grad; Backend Engineer  –  New Grad; Backend Engineer   New Grad | - | none | accepted |
| TITLE-080 | 86 | 6. Related titles that are often the same job | `Frontend Engineer - New Grad` | `frontend engineer new grad` | Frontend Engineer - New Grad; Frontend Engineer  –  New Grad; Frontend Engineer   New Grad; Front End Engineer - New Grad; Front-End Engineer - New Grad | - | none | accepted |
| TITLE-081 | 87 | 6. Related titles that are often the same job | `Product Engineer - New Grad` | `product engineer new grad` | Product Engineer - New Grad; Product Engineer  –  New Grad; Product Engineer   New Grad | - | none | accepted |
| TITLE-082 | 88 | 6. Related titles that are often the same job | `Software Engineer - AI/ML (New Grad)` | `software engineer ai/ml new grad` | Software Engineer - AI/ML (New Grad); Software Engineer  –  AI/ML (New Grad); Software Engineer   AI/ML (New Grad) | SWE, AI/ML | none | accepted |

### Search Strings & Exclusions (`jobs_name_978c1a33.txt` Section 7)

- Line 93: `("software engineer" OR "software developer" OR "full stack" OR "full-stack" OR "fullstack") AND ("new grad" OR "new graduate" OR "university grad" OR "early career" OR "entry level" OR "entry-level" OR "recent graduate" OR "junior" OR "associate")`
- Line 97: `("Software Engineer I" OR "Software Engineer 1" OR "SDE I" OR "SDE 1" OR "Software Development Engineer I" OR "Developer I" OR "Engineer I")`
- Line 101: `site:boards.greenhouse.io OR site:jobs.lever.co OR site:myworkdayjobs.com "software engineer" ("new grad" OR "early career" OR "2027")`
- Line 105: `NOT (senior OR sr OR staff OR principal OR lead OR "II" OR "III" OR manager)`

## 4. Source Domains Intake Ledger (`attachment_0a099647.txt` — All 395 Lines / 366 Unique Entries)

| Unique ID | Lines | Raw Entry | Normalized URL | Inferred Type (Inference) | Disposition | Reason |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| SRC-001 | 1 | `myworkdayjobs.com` | `https://myworkdayjobs.com` | ats_platform_root_or_api | active_platform_root | ATS platform/API root; validated directly and paired with concrete local employer board slugs |
| SRC-002 | 2 | `boards-api.greenhouse.io` | `https://boards-api.greenhouse.io` | ats_platform_root_or_api | active_platform_root | ATS platform/API root; validated directly and paired with concrete local employer board slugs |
| SRC-003 | 3 | `api.ashbyhq.com` | `https://api.ashbyhq.com` | ats_platform_root_or_api | active_platform_root | ATS platform/API root; validated directly and paired with concrete local employer board slugs |
| SRC-004 | 4 | `api.lever.co` | `https://api.lever.co` | ats_platform_root_or_api | active_platform_root | ATS platform/API root; validated directly and paired with concrete local employer board slugs |
| SRC-005 | 5 | `careers.rocket.com` | `https://careers.rocket.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-006 | 6, 15 | `careers.leidos.com` | `https://careers.leidos.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-007 | 7, 13 | `identity.digital` | `https://identity.digital` | employer_career_host | active_source_host | Direct employer career site |
| SRC-008 | 8, 14 | `www.identity.digital` | `https://www.identity.digital` | employer_career_host | active_source_host | Direct employer career site |
| SRC-009 | 9 | `donuts.hrmdirect.com` | `https://donuts.hrmdirect.com` | ats_tenant | active_source_host | Third-party ATS tenant host |
| SRC-010 | 10 | `jobs.bitsotoatoms.com` | `https://jobs.bitsotoatoms.com` | ambiguous_or_suspect_typo | flagged_ambiguous | Short domain or possible typo of jobs.bitstoatoms.com; retained for explicit validation without silent drop |
| SRC-011 | 11, 288 | `bs.com` | `https://bs.com` | ambiguous_or_suspect_typo | flagged_ambiguous | Short domain or possible typo of jobs.bitstoatoms.com; retained for explicit validation without silent drop |
| SRC-012 | 12, 169 | `jacobs.taleo.net` | `https://jacobs.taleo.net` | taleo_tenant | active_source_host | Taleo tenant host |
| SRC-013 | 16 | `www.ust.com` | `https://www.ust.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-014 | 17 | `careers.ust.com` | `https://careers.ust.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-015 | 18 | `www.healthproof.com` | `https://www.healthproof.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-016 | 19 | `healthproof.com` | `https://healthproof.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-017 | 20 | `worldscape.ai` | `https://worldscape.ai` | employer_career_host | active_source_host | Direct employer career site |
| SRC-018 | 21 | `raw.githubusercontent.com` | `https://raw.githubusercontent.com` | aggregator_or_feed | active_source_host | Job aggregator or raw feed host |
| SRC-019 | 22 | `zillow.wd5.myworkdayjobs.com` | `https://zillow.wd5.myworkdayjobs.com` | workday_tenant | active_source_host | Workday tenant host |
| SRC-020 | 23 | `tmobile.wd1.myworkdayjobs.com` | `https://tmobile.wd1.myworkdayjobs.com` | workday_tenant | active_source_host | Workday tenant host |
| SRC-021 | 24 | `nvidia.wd5.myworkdayjobs.com` | `https://nvidia.wd5.myworkdayjobs.com` | workday_tenant | active_source_host | Workday tenant host |
| SRC-022 | 25 | `ffive.wd5.myworkdayjobs.com` | `https://ffive.wd5.myworkdayjobs.com` | workday_tenant | active_source_host | Workday tenant host |
| SRC-023 | 26 | `remitly.wd5.myworkdayjobs.com` | `https://remitly.wd5.myworkdayjobs.com` | workday_tenant | active_source_host | Workday tenant host |
| SRC-024 | 27 | `nordstrom.wd501.myworkdayjobs.com` | `https://nordstrom.wd501.myworkdayjobs.com` | workday_tenant | active_source_host | Workday tenant host |
| SRC-025 | 28 | `expedia.wd108.myworkdayjobs.com` | `https://expedia.wd108.myworkdayjobs.com` | workday_tenant | active_source_host | Workday tenant host |
| SRC-026 | 29 | `salesforce.wd12.myworkdayjobs.com` | `https://salesforce.wd12.myworkdayjobs.com` | workday_tenant | active_source_host | Workday tenant host |
| SRC-027 | 30 | `*.myworkdayjobs.com` | `(pattern-only)` | wildcard_ats_pattern | pattern_rule_only | Wildcard pattern cannot be fetched directly; preserved as ATS classification rule |
| SRC-028 | 31 | `apply.careers.microsoft.com` | `https://apply.careers.microsoft.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-029 | 32 | `www.amazon.jobs` | `https://www.amazon.jobs` | employer_career_host | active_source_host | Direct employer career site |
| SRC-030 | 33, 148 | `job-boards.greenhouse.io` | `https://job-boards.greenhouse.io` | ats_platform_root_or_api | active_platform_root | ATS platform/API root; validated directly and paired with concrete local employer board slugs |
| SRC-031 | 34, 149 | `jobs.ashbyhq.com` | `https://jobs.ashbyhq.com` | ats_platform_root_or_api | active_platform_root | ATS platform/API root; validated directly and paired with concrete local employer board slugs |
| SRC-032 | 35, 150 | `jobs.lever.co` | `https://jobs.lever.co` | ats_platform_root_or_api | active_platform_root | ATS platform/API root; validated directly and paired with concrete local employer board slugs |
| SRC-033 | 36, 154 | `www.metacareers.com` | `https://www.metacareers.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-034 | 37, 151 | `www.google.com` | `https://www.google.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-035 | 38, 156 | `careers.t-mobile.com` | `https://careers.t-mobile.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-036 | 39, 152 | `jobs.boeing.com` | `https://jobs.boeing.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-037 | 40 | `corporatejobs-alaskaair.icims.com` | `https://corporatejobs-alaskaair.icims.com` | icims_tenant | active_source_host | iCIMS tenant host |
| SRC-038 | 41, 155 | `www.pinterestcareers.com` | `https://www.pinterestcareers.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-039 | 42, 153 | `www.governmentjobs.com` | `https://www.governmentjobs.com` | aggregator_or_feed | active_source_host | Job aggregator or raw feed host |
| SRC-040 | 43, 95 | `lifeattiktok.com` | `https://lifeattiktok.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-041 | 44, 86 | `jobs.bytedance.com` | `https://jobs.bytedance.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-042 | 45, 68 | `boards.greenhouse.io` | `https://boards.greenhouse.io` | ats_platform_root_or_api | active_platform_root | ATS platform/API root; validated directly and paired with concrete local employer board slugs |
| SRC-043 | 46, 85 | `jobs.apple.com` | `https://jobs.apple.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-044 | 47, 107 | `www.tesla.com` | `https://www.tesla.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-045 | 48, 108 | `www.uber.com` | `https://www.uber.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-046 | 49, 98 | `stripe.com` | `https://stripe.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-047 | 50, 78 | `careers.snowflake.com` | `https://careers.snowflake.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-048 | 51, 58 | `*.icims.com` | `(pattern-only)` | wildcard_ats_pattern | pattern_rule_only | Wildcard pattern cannot be fetched directly; preserved as ATS classification rule |
| SRC-049 | 52, 59 | `*.oraclecloud.com` | `(pattern-only)` | wildcard_ats_pattern | pattern_rule_only | Wildcard pattern cannot be fetched directly; preserved as ATS classification rule |
| SRC-050 | 53, 92 | `jobs.smartrecruiters.com` | `https://jobs.smartrecruiters.com` | ats_platform_root_or_api | active_platform_root | ATS platform/API root; validated directly and paired with concrete local employer board slugs |
| SRC-051 | 54, 91 | `api.smartrecruiters.com` | `https://api.smartrecruiters.com` | ats_platform_root_or_api | active_platform_root | ATS platform/API root; validated directly and paired with concrete local employer board slugs |
| SRC-052 | 55, 63 | `*.eightfold.ai` | `(pattern-only)` | wildcard_ats_pattern | pattern_rule_only | Wildcard pattern cannot be fetched directly; preserved as ATS classification rule |
| SRC-053 | 56, 146 | `jobright.ai` | `https://jobright.ai` | aggregator_or_feed | active_source_host | Job aggregator or raw feed host |
| SRC-054 | 57, 147 | `wellfound.com` | `https://wellfound.com` | aggregator_or_feed | active_source_host | Job aggregator or raw feed host |
| SRC-055 | 60 | `*.taleo.net` | `(pattern-only)` | wildcard_ats_pattern | pattern_rule_only | Wildcard pattern cannot be fetched directly; preserved as ATS classification rule |
| SRC-056 | 61 | `*.applytojob.com` | `(pattern-only)` | wildcard_ats_pattern | pattern_rule_only | Wildcard pattern cannot be fetched directly; preserved as ATS classification rule |
| SRC-057 | 62 | `*.bamboohr.com` | `(pattern-only)` | wildcard_ats_pattern | pattern_rule_only | Wildcard pattern cannot be fetched directly; preserved as ATS classification rule |
| SRC-058 | 64 | `*.myworkdaysite.com` | `(pattern-only)` | wildcard_ats_pattern | pattern_rule_only | Wildcard pattern cannot be fetched directly; preserved as ATS classification rule |
| SRC-059 | 65 | `amazon.jobs` | `https://amazon.jobs` | employer_career_host | active_source_host | Direct employer career site |
| SRC-060 | 66 | `amperity.com` | `https://amperity.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-061 | 67 | `ats.rippling.com` | `https://ats.rippling.com` | ats_platform_root_or_api | active_platform_root | ATS platform/API root; validated directly and paired with concrete local employer board slugs |
| SRC-062 | 69 | `careers.airbnb.com` | `https://careers.airbnb.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-063 | 70 | `careers.amd.com` | `https://careers.amd.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-064 | 71 | `careers.bcg.com` | `https://careers.bcg.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-065 | 72 | `careers.cisco.com` | `https://careers.cisco.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-066 | 73 | `careers.dat.com` | `https://careers.dat.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-067 | 74 | `careers.nordstrom.com` | `https://careers.nordstrom.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-068 | 75 | `careers.pnnl.gov` | `https://careers.pnnl.gov` | employer_career_host | active_source_host | Direct employer career site |
| SRC-069 | 76 | `careers.qualitestgroup.com` | `https://careers.qualitestgroup.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-070 | 77 | `careers.seattlechildrens.org` | `https://careers.seattlechildrens.org` | employer_career_host | active_source_host | Direct employer career site |
| SRC-071 | 79 | `careers.talkdesk.com` | `https://careers.talkdesk.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-072 | 80 | `careers.twitch.com` | `https://careers.twitch.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-073 | 81 | `careersatdoordash.com` | `https://careersatdoordash.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-074 | 82 | `coreweave.com` | `https://coreweave.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-075 | 83 | `explore.enercon.com` | `https://explore.enercon.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-076 | 84 | `higher.gs.com` | `https://higher.gs.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-077 | 87 | `jobs.careers.microsoft.com` | `https://jobs.careers.microsoft.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-078 | 88 | `jobs.farmersinsurance.com` | `https://jobs.farmersinsurance.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-079 | 89 | `jobs.jobvite.com` | `https://jobs.jobvite.com` | ats_platform_root_or_api | active_platform_root | ATS platform/API root; validated directly and paired with concrete local employer board slugs |
| SRC-080 | 90 | `jobs.paccar.com` | `https://jobs.paccar.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-081 | 93 | `jobs.uber.com` | `https://jobs.uber.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-082 | 94 | `joinbytedance.com` | `https://joinbytedance.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-083 | 96 | `sofi.com` | `https://sofi.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-084 | 97 | `stokespace.com` | `https://stokespace.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-085 | 99 | `westmonroe.com` | `https://westmonroe.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-086 | 100 | `www.databricks.com` | `https://www.databricks.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-087 | 101 | `www.digitalocean.com` | `https://www.digitalocean.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-088 | 102 | `www.disneycareers.com` | `https://www.disneycareers.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-089 | 103 | `www.equipmentshare.com` | `https://www.equipmentshare.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-090 | 104 | `www.nexhealth.com` | `https://www.nexhealth.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-091 | 105 | `www.qualtrics.com` | `https://www.qualtrics.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-092 | 106 | `www.sofi.com` | `https://www.sofi.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-093 | 109 | `campus-americas.icims.com` | `https://campus-americas.icims.com` | icims_tenant | active_source_host | iCIMS tenant host |
| SRC-094 | 110 | `campus-libertymutual.icims.com` | `https://campus-libertymutual.icims.com` | icims_tenant | active_source_host | iCIMS tenant host |
| SRC-095 | 111 | `careers-americas.icims.com` | `https://careers-americas.icims.com` | icims_tenant | active_source_host | iCIMS tenant host |
| SRC-096 | 112 | `careers-beyondsoft.icims.com` | `https://careers-beyondsoft.icims.com` | icims_tenant | active_source_host | iCIMS tenant host |
| SRC-097 | 113 | `careers-framatome.icims.com` | `https://careers-framatome.icims.com` | icims_tenant | active_source_host | iCIMS tenant host |
| SRC-098 | 114 | `careers-gdms.icims.com` | `https://careers-gdms.icims.com` | icims_tenant | active_source_host | iCIMS tenant host |
| SRC-099 | 115 | `careers-geosyntec.icims.com` | `https://careers-geosyntec.icims.com` | icims_tenant | active_source_host | iCIMS tenant host |
| SRC-100 | 116 | `careers-libertymutual.icims.com` | `https://careers-libertymutual.icims.com` | icims_tenant | active_source_host | iCIMS tenant host |
| SRC-101 | 117 | `careers-nakupuna.icims.com` | `https://careers-nakupuna.icims.com` | icims_tenant | active_source_host | iCIMS tenant host |
| SRC-102 | 118 | `careers-tierpoint.icims.com` | `https://careers-tierpoint.icims.com` | icims_tenant | active_source_host | iCIMS tenant host |
| SRC-103 | 119 | `globalcareers-atlassian.icims.com` | `https://globalcareers-atlassian.icims.com` | icims_tenant | active_source_host | iCIMS tenant host |
| SRC-104 | 120 | `university-uber.icims.com` | `https://university-uber.icims.com` | icims_tenant | active_source_host | iCIMS tenant host |
| SRC-105 | 121 | `uscareers-bruker.icims.com` | `https://uscareers-bruker.icims.com` | icims_tenant | active_source_host | iCIMS tenant host |
| SRC-106 | 122 | `uscareers-docusign.icims.com` | `https://uscareers-docusign.icims.com` | icims_tenant | active_source_host | iCIMS tenant host |
| SRC-107 | 123 | `wholesale-harborfoods.icims.com` | `https://wholesale-harborfoods.icims.com` | icims_tenant | active_source_host | iCIMS tenant host |
| SRC-108 | 124 | `ebwb.fa.us2.oraclecloud.com` | `https://ebwb.fa.us2.oraclecloud.com` | oracle_cloud_tenant | active_source_host | Oracle Cloud Recruiting tenant host |
| SRC-109 | 125 | `edyy.fa.us2.oraclecloud.com` | `https://edyy.fa.us2.oraclecloud.com` | oracle_cloud_tenant | active_source_host | Oracle Cloud Recruiting tenant host |
| SRC-110 | 126 | `eeho.fa.us2.oraclecloud.com` | `https://eeho.fa.us2.oraclecloud.com` | oracle_cloud_tenant | active_source_host | Oracle Cloud Recruiting tenant host |
| SRC-111 | 127 | `ejta.fa.us6.oraclecloud.com` | `https://ejta.fa.us6.oraclecloud.com` | oracle_cloud_tenant | active_source_host | Oracle Cloud Recruiting tenant host |
| SRC-112 | 128 | `emit.fa.ca3.oraclecloud.com` | `https://emit.fa.ca3.oraclecloud.com` | oracle_cloud_tenant | active_source_host | Oracle Cloud Recruiting tenant host |
| SRC-113 | 129 | `fa-erqb-saasfaprod1.fa.ocs.oraclecloud.com` | `https://fa-erqb-saasfaprod1.fa.ocs.oraclecloud.com` | oracle_cloud_tenant | active_source_host | Oracle Cloud Recruiting tenant host |
| SRC-114 | 130 | `fa-eups-saasfaprod1.fa.ocs.oraclecloud.com` | `https://fa-eups-saasfaprod1.fa.ocs.oraclecloud.com` | oracle_cloud_tenant | active_source_host | Oracle Cloud Recruiting tenant host |
| SRC-115 | 131 | `hdpc.fa.us2.oraclecloud.com` | `https://hdpc.fa.us2.oraclecloud.com` | oracle_cloud_tenant | active_source_host | Oracle Cloud Recruiting tenant host |
| SRC-116 | 132 | `aa243.taleo.net` | `https://aa243.taleo.net` | taleo_tenant | active_source_host | Taleo tenant host |
| SRC-117 | 133 | `archetypestrategy.applytojob.com` | `https://archetypestrategy.applytojob.com` | ats_tenant | active_source_host | Third-party ATS tenant host |
| SRC-118 | 134 | `freshconsulting.applytojob.com` | `https://freshconsulting.applytojob.com` | ats_tenant | active_source_host | Third-party ATS tenant host |
| SRC-119 | 135 | `conetec.bamboohr.com` | `https://conetec.bamboohr.com` | ats_tenant | active_source_host | Third-party ATS tenant host |
| SRC-120 | 136 | `starbucks.eightfold.ai` | `https://starbucks.eightfold.ai` | eightfold_tenant | active_source_host | Eightfold.ai tenant host |
| SRC-121 | 137 | `wd1.myworkdaysite.com` | `https://wd1.myworkdaysite.com` | workday_tenant | active_source_host | Workday tenant host |
| SRC-122 | 138 | `wd3.myworkdaysite.com` | `https://wd3.myworkdaysite.com` | workday_tenant | active_source_host | Workday tenant host |
| SRC-123 | 139 | `wd5.myworkdaysite.com` | `https://wd5.myworkdaysite.com` | workday_tenant | active_source_host | Workday tenant host |
| SRC-124 | 140 | `careers.costco.com` | `https://careers.costco.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-125 | 141 | `careers.redfin.com` | `https://careers.redfin.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-126 | 142 | `careers.starbucks.com` | `https://careers.starbucks.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-127 | 143 | `apply.starbucks.com` | `https://apply.starbucks.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-128 | 144 | `careers.oracle.com` | `https://careers.oracle.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-129 | 145 | `jobs.sap.com` | `https://jobs.sap.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-130 | 157 | `api.lifeattiktok.com` | `https://api.lifeattiktok.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-131 | 158 | `*.breezy.hr` | `(pattern-only)` | wildcard_ats_pattern | pattern_rule_only | Wildcard pattern cannot be fetched directly; preserved as ATS classification rule |
| SRC-132 | 159 | `*.recruitee.com` | `(pattern-only)` | wildcard_ats_pattern | pattern_rule_only | Wildcard pattern cannot be fetched directly; preserved as ATS classification rule |
| SRC-133 | 160 | `*.pinpointhq.com` | `(pattern-only)` | wildcard_ats_pattern | pattern_rule_only | Wildcard pattern cannot be fetched directly; preserved as ATS classification rule |
| SRC-134 | 161 | `*.avature.net` | `(pattern-only)` | wildcard_ats_pattern | pattern_rule_only | Wildcard pattern cannot be fetched directly; preserved as ATS classification rule |
| SRC-135 | 162 | `*.teamtailor.com` | `(pattern-only)` | wildcard_ats_pattern | pattern_rule_only | Wildcard pattern cannot be fetched directly; preserved as ATS classification rule |
| SRC-136 | 163 | `*.workable.com` | `(pattern-only)` | wildcard_ats_pattern | pattern_rule_only | Wildcard pattern cannot be fetched directly; preserved as ATS classification rule |
| SRC-137 | 164 | `*.paylocity.com` | `(pattern-only)` | wildcard_ats_pattern | pattern_rule_only | Wildcard pattern cannot be fetched directly; preserved as ATS classification rule |
| SRC-138 | 165 | `*.brassring.com` | `(pattern-only)` | wildcard_ats_pattern | pattern_rule_only | Wildcard pattern cannot be fetched directly; preserved as ATS classification rule |
| SRC-139 | 166 | `*.ultipro.com` | `(pattern-only)` | wildcard_ats_pattern | pattern_rule_only | Wildcard pattern cannot be fetched directly; preserved as ATS classification rule |
| SRC-140 | 167 | `*.dayforcehcm.com` | `(pattern-only)` | wildcard_ats_pattern | pattern_rule_only | Wildcard pattern cannot be fetched directly; preserved as ATS classification rule |
| SRC-141 | 168 | `*.dover.com` | `(pattern-only)` | wildcard_ats_pattern | pattern_rule_only | Wildcard pattern cannot be fetched directly; preserved as ATS classification rule |
| SRC-142 | 170 | `job-boards.eu.greenhouse.io` | `https://job-boards.eu.greenhouse.io` | ats_platform_root_or_api | active_platform_root | ATS platform/API root; validated directly and paired with concrete local employer board slugs |
| SRC-143 | 171 | `jobs.eu.lever.co` | `https://jobs.eu.lever.co` | ats_platform_root_or_api | active_platform_root | ATS platform/API root; validated directly and paired with concrete local employer board slugs |
| SRC-144 | 172 | `www.westmonroe.com` | `https://www.westmonroe.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-145 | 173 | `careers.jhuapl.edu` | `https://careers.jhuapl.edu` | employer_career_host | active_source_host | Direct employer career site |
| SRC-146 | 174 | `jobs.l3harris.com` | `https://jobs.l3harris.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-147 | 175 | `careers.garmin.com` | `https://careers.garmin.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-148 | 176 | `careers.roblox.com` | `https://careers.roblox.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-149 | 177 | `www.citadelsecurities.com` | `https://www.citadelsecurities.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-150 | 178 | `careers.qualcomm.com` | `https://careers.qualcomm.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-151 | 179 | `apply.deloitte.com` | `https://apply.deloitte.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-152 | 180 | `www.hudsonrivertrading.com` | `https://www.hudsonrivertrading.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-153 | 181 | `careers.adobe.com` | `https://careers.adobe.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-154 | 182 | `www.oldmissioncapital.com` | `https://www.oldmissioncapital.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-155 | 183 | `www.ixl.com` | `https://www.ixl.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-156 | 184 | `careers.noblis.org` | `https://careers.noblis.org` | employer_career_host | active_source_host | Direct employer career site |
| SRC-157 | 185 | `www.akunacapital.com` | `https://www.akunacapital.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-158 | 186 | `careers.westinghousenuclear.com` | `https://careers.westinghousenuclear.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-159 | 187 | `careers.acuityinc.com` | `https://careers.acuityinc.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-160 | 188 | `www.esri.com` | `https://www.esri.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-161 | 189 | `jobs.keysight.com` | `https://jobs.keysight.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-162 | 190 | `jobs.supermicro.com` | `https://jobs.supermicro.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-163 | 191 | `www.optiver.com` | `https://www.optiver.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-164 | 192 | `www.shopify.com` | `https://www.shopify.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-165 | 193 | `careers.formlabs.com` | `https://careers.formlabs.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-166 | 194 | `nuro.ai` | `https://nuro.ai` | employer_career_host | active_source_host | Direct employer career site |
| SRC-167 | 195 | `www.asm.com` | `https://www.asm.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-168 | 196 | `optiver.com` | `https://optiver.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-169 | 197 | `spa.jibeapply.com` | `https://spa.jibeapply.com` | ats_tenant | active_source_host | Third-party ATS tenant host |
| SRC-170 | 198 | `app.careerpuck.com` | `https://app.careerpuck.com` | ats_tenant | active_source_host | Third-party ATS tenant host |
| SRC-171 | 199 | `careers.varsitybrands.com` | `https://careers.varsitybrands.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-172 | 200 | `eyglobal.yello.co` | `https://eyglobal.yello.co` | ats_tenant | active_source_host | Third-party ATS tenant host |
| SRC-173 | 201 | `jobs.intuit.com` | `https://jobs.intuit.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-174 | 202 | `careers.publicisgroupe.com` | `https://careers.publicisgroupe.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-175 | 203 | `careers.akima.com` | `https://careers.akima.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-176 | 204 | `careers.arcfield.com` | `https://careers.arcfield.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-177 | 205 | `www.smxtech.com` | `https://www.smxtech.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-178 | 206 | `careers.viasat.com` | `https://careers.viasat.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-179 | 207 | `careers.vtgdefense.com` | `https://careers.vtgdefense.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-180 | 208 | `www.tower-research.com` | `https://www.tower-research.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-181 | 209 | `c3.ai` | `https://c3.ai` | employer_career_host | active_source_host | Direct employer career site |
| SRC-182 | 210 | `careers.duolingo.com` | `https://careers.duolingo.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-183 | 211 | `careers.gov2x.com` | `https://careers.gov2x.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-184 | 212 | `www.citadel.com` | `https://www.citadel.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-185 | 213 | `careers.capgemini.com` | `https://careers.capgemini.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-186 | 214 | `www.weareroku.com` | `https://www.weareroku.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-187 | 215 | `aurora.tech` | `https://aurora.tech` | employer_career_host | active_source_host | Direct employer career site |
| SRC-188 | 216 | `careers.withwaymo.com` | `https://careers.withwaymo.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-189 | 217 | `careers.astrion.us` | `https://careers.astrion.us` | employer_career_host | active_source_host | Direct employer career site |
| SRC-190 | 218 | `careers.na.panasonic.com` | `https://careers.na.panasonic.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-191 | 219 | `jobs.aon.com` | `https://jobs.aon.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-192 | 220 | `www.pathai.com` | `https://www.pathai.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-193 | 221 | `www.nuro.ai` | `https://www.nuro.ai` | employer_career_host | active_source_host | Direct employer career site |
| SRC-194 | 222 | `careers.tranetechnologies.com` | `https://careers.tranetechnologies.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-195 | 223 | `careers.rivian.com` | `https://careers.rivian.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-196 | 224 | `careers.sam.biz` | `https://careers.sam.biz` | employer_career_host | active_source_host | Direct employer career site |
| SRC-197 | 225 | `assaabloy.jobs2web.com` | `https://assaabloy.jobs2web.com` | ats_tenant | active_source_host | Third-party ATS tenant host |
| SRC-198 | 226 | `jobs.exxonmobil.com` | `https://jobs.exxonmobil.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-199 | 227 | `careers.medpace.com` | `https://careers.medpace.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-200 | 228 | `careers.msasafety.com` | `https://careers.msasafety.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-201 | 229 | `jobs.mcdonalds.com` | `https://jobs.mcdonalds.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-202 | 230 | `jobs.baesystems.com` | `https://jobs.baesystems.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-203 | 231 | `www.redventures.com` | `https://www.redventures.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-204 | 232 | `seatgeek.com` | `https://seatgeek.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-205 | 233 | `imacorp.com` | `https://imacorp.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-206 | 234 | `otter.ai` | `https://otter.ai` | employer_career_host | active_source_host | Direct employer career site |
| SRC-207 | 235 | `www.quinstreet.com` | `https://www.quinstreet.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-208 | 236 | `www.trexsolutionsllc.com` | `https://www.trexsolutionsllc.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-209 | 237 | `careers.blackrock.com` | `https://careers.blackrock.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-210 | 238 | `careers.mastercard.com` | `https://careers.mastercard.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-211 | 239 | `careers.servicenow.com` | `https://careers.servicenow.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-212 | 240 | `db.recsolu.com` | `https://db.recsolu.com` | ats_tenant | active_source_host | Third-party ATS tenant host |
| SRC-213 | 241 | `instacart.careers` | `https://instacart.careers` | employer_career_host | active_source_host | Direct employer career site |
| SRC-214 | 242 | `jobs.zs.com` | `https://jobs.zs.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-215 | 243 | `lucidmotors.com` | `https://lucidmotors.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-216 | 244 | `study.com` | `https://study.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-217 | 245 | `www.boerboeltrading.com` | `https://www.boerboeltrading.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-218 | 246 | `www.janestreet.com` | `https://www.janestreet.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-219 | 247 | `www.jumptrading.com` | `https://www.jumptrading.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-220 | 248 | `www.newrocket.com` | `https://www.newrocket.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-221 | 249 | `www.rentec.com` | `https://www.rentec.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-222 | 250 | `jobs.halliburton.com` | `https://jobs.halliburton.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-223 | 251 | `careers.duke.edu` | `https://careers.duke.edu` | employer_career_host | active_source_host | Direct employer career site |
| SRC-224 | 252 | `corningjobs.corning.com` | `https://corningjobs.corning.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-225 | 253 | `careers.itw.com` | `https://careers.itw.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-226 | 254 | `jobs.ea.com` | `https://jobs.ea.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-227 | 255 | `jobs.uhsinc.com` | `https://jobs.uhsinc.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-228 | 256 | `careers.aqr.com` | `https://careers.aqr.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-229 | 257 | `x.company` | `https://x.company` | employer_career_host | active_source_host | Direct employer career site |
| SRC-230 | 258 | `careers.bowman.com` | `https://careers.bowman.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-231 | 259 | `about.nextdoor.com` | `https://about.nextdoor.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-232 | 260 | `careers.leviton.com` | `https://careers.leviton.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-233 | 261 | `jobs.ubs.com` | `https://jobs.ubs.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-234 | 262 | `slice.careers` | `https://slice.careers` | employer_career_host | active_source_host | Direct employer career site |
| SRC-235 | 263 | `www.zipline.com` | `https://www.zipline.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-236 | 264 | `careers.thehersheycompany.com` | `https://careers.thehersheycompany.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-237 | 265 | `careers.zimmerbiomet.com` | `https://careers.zimmerbiomet.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-238 | 266 | `dexisonline.com` | `https://dexisonline.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-239 | 267 | `www.okta.com` | `https://www.okta.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-240 | 268 | `www.samsara.com` | `https://www.samsara.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-241 | 269 | `www.spotandtango.com` | `https://www.spotandtango.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-242 | 270 | `careers.aflac.com` | `https://careers.aflac.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-243 | 271 | `careers.aptean.com` | `https://careers.aptean.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-244 | 272 | `careers.navistar.com` | `https://careers.navistar.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-245 | 273 | `careers.upstart.com` | `https://careers.upstart.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-246 | 274 | `getfiber.ai` | `https://getfiber.ai` | employer_career_host | active_source_host | Direct employer career site |
| SRC-247 | 275 | `point.com` | `https://point.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-248 | 276 | `www.braincorp.com` | `https://www.braincorp.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-249 | 277 | `www.d2l.com` | `https://www.d2l.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-250 | 278 | `www.itradenetwork.com` | `https://www.itradenetwork.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-251 | 279 | `www.jamf.com` | `https://www.jamf.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-252 | 280 | `www.keenfootwear.com` | `https://www.keenfootwear.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-253 | 281 | `www.metrostar.com` | `https://www.metrostar.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-254 | 282 | `www.rubrik.com` | `https://www.rubrik.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-255 | 283 | `www.thg.com` | `https://www.thg.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-256 | 284 | `ast-science.com` | `https://ast-science.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-257 | 285 | `avathon.com` | `https://avathon.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-258 | 286 | `bambusdev.my.site.com` | `https://bambusdev.my.site.com` | ats_tenant | active_source_host | Third-party ATS tenant host |
| SRC-259 | 287 | `block.xyz` | `https://block.xyz` | employer_career_host | active_source_host | Direct employer career site |
| SRC-260 | 289 | `careers.appian.com` | `https://careers.appian.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-261 | 290 | `careers.arm.com` | `https://careers.arm.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-262 | 291 | `careers.circle.com` | `https://careers.circle.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-263 | 292 | `careers.codan.com.au` | `https://careers.codan.com.au` | employer_career_host | active_source_host | Direct employer career site |
| SRC-264 | 293 | `careers.govcio.com` | `https://careers.govcio.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-265 | 294 | `careers.international.com` | `https://careers.international.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-266 | 295 | `careers.leonardodrs.com` | `https://careers.leonardodrs.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-267 | 296 | `careers.lutron.com` | `https://careers.lutron.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-268 | 297 | `careers.point72.com` | `https://careers.point72.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-269 | 298 | `careers.quadient.com` | `https://careers.quadient.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-270 | 299 | `careers.sig.com` | `https://careers.sig.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-271 | 300 | `careers.tripadvisor.com` | `https://careers.tripadvisor.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-272 | 301 | `careers.unitedhealthgroup.com` | `https://careers.unitedhealthgroup.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-273 | 302 | `d3.com` | `https://d3.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-274 | 303 | `davincitrading.com` | `https://davincitrading.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-275 | 304 | `discounttire.jibeapply.com` | `https://discounttire.jibeapply.com` | ats_tenant | active_source_host | Third-party ATS tenant host |
| SRC-276 | 305 | `divergehealth.org` | `https://divergehealth.org` | employer_career_host | active_source_host | Direct employer career site |
| SRC-277 | 306 | `hover.to` | `https://hover.to` | employer_career_host | active_source_host | Direct employer career site |
| SRC-278 | 307 | `jobs.battelle.org` | `https://jobs.battelle.org` | employer_career_host | active_source_host | Direct employer career site |
| SRC-279 | 308 | `jobs.bentley.com` | `https://jobs.bentley.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-280 | 309 | `jobs.bitstoatoms.com` | `https://jobs.bitstoatoms.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-281 | 310 | `jobs.citi.com` | `https://jobs.citi.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-282 | 311 | `jobs.comcast.com` | `https://jobs.comcast.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-283 | 312 | `jobs.cvshealth.com` | `https://jobs.cvshealth.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-284 | 313 | `jobs.gusto.com` | `https://jobs.gusto.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-285 | 314 | `jobs.royalcaribbeangroup.com` | `https://jobs.royalcaribbeangroup.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-286 | 315 | `jobs.spectrum.com` | `https://jobs.spectrum.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-287 | 316 | `join.atlassian.com` | `https://join.atlassian.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-288 | 317 | `join.softheon.com` | `https://join.softheon.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-289 | 318 | `linksquares.com` | `https://linksquares.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-290 | 319 | `lumenalta.com` | `https://lumenalta.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-291 | 320 | `motional.com` | `https://motional.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-292 | 321 | `remodelhealth.com` | `https://remodelhealth.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-293 | 322 | `revionics.com` | `https://revionics.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-294 | 323 | `tower-research.com` | `https://tower-research.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-295 | 324 | `triafed.com` | `https://triafed.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-296 | 325 | `unity.com` | `https://unity.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-297 | 326 | `www.alticeusacareers.com` | `https://www.alticeusacareers.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-298 | 327 | `www.careers.peraton.com` | `https://www.careers.peraton.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-299 | 328 | `www.coalitioninc.com` | `https://www.coalitioninc.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-300 | 329 | `www.collective.com` | `https://www.collective.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-301 | 330 | `www.commure.com` | `https://www.commure.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-302 | 331 | `www.doppel.com` | `https://www.doppel.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-303 | 332 | `www.drw.com` | `https://www.drw.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-304 | 333 | `www.globalrelay.com` | `https://www.globalrelay.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-305 | 334 | `www.hashicorp.com` | `https://www.hashicorp.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-306 | 335 | `www.imc.com` | `https://www.imc.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-307 | 336 | `www.kkr.com` | `https://www.kkr.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-308 | 337 | `www.lumafield.com` | `https://www.lumafield.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-309 | 338 | `www.orioninc.com` | `https://www.orioninc.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-310 | 339 | `www.pega.com` | `https://www.pega.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-311 | 340 | `www.perplexity.ai` | `https://www.perplexity.ai` | employer_career_host | active_source_host | Direct employer career site |
| SRC-312 | 341 | `www.praetorian.com` | `https://www.praetorian.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-313 | 342 | `www.precisely.com` | `https://www.precisely.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-314 | 343 | `www.t2systems.com` | `https://www.t2systems.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-315 | 344 | `www.tryprofound.com` | `https://www.tryprofound.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-316 | 345 | `www.valkyrietrading.com` | `https://www.valkyrietrading.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-317 | 346 | `www.williamblair.com` | `https://www.williamblair.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-318 | 347 | `careers.huntingtoningalls.com` | `https://careers.huntingtoningalls.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-319 | 348 | `careers.nrgenergy.com` | `https://careers.nrgenergy.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-320 | 349 | `eosits.com` | `https://eosits.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-321 | 350 | `www.bursonglobal.com` | `https://www.bursonglobal.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-322 | 351 | `careers.dollargeneral.com` | `https://careers.dollargeneral.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-323 | 352 | `aramarkcareers.com` | `https://aramarkcareers.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-324 | 353 | `careers.mcdean.com` | `https://careers.mcdean.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-325 | 354 | `jobs.nexteraenergy.com` | `https://jobs.nexteraenergy.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-326 | 355 | `jobs.ulalaunch.com` | `https://jobs.ulalaunch.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-327 | 356 | `seagatecareers.com` | `https://seagatecareers.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-328 | 357 | `careers.gulfstream.com` | `https://careers.gulfstream.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-329 | 358 | `careers.dominionenergy.com` | `https://careers.dominionenergy.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-330 | 359 | `careers.hellofresh.com` | `https://careers.hellofresh.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-331 | 360 | `careers.paramount.com` | `https://careers.paramount.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-332 | 361 | `jobs.constellationenergy.com` | `https://jobs.constellationenergy.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-333 | 362 | `mhicareers.com` | `https://mhicareers.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-334 | 363 | `career.sonepar.com` | `https://career.sonepar.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-335 | 364 | `jobs.entergy.com` | `https://jobs.entergy.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-336 | 365 | `jobs.hunterdouglas.com` | `https://jobs.hunterdouglas.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-337 | 366 | `careers-americas.hyundai.com` | `https://careers-americas.hyundai.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-338 | 367 | `careers.ctg.com` | `https://careers.ctg.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-339 | 368 | `careers.ey.com` | `https://careers.ey.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-340 | 369 | `careers.quest-global.com` | `https://careers.quest-global.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-341 | 370 | `internaljobs.centurylink.com` | `https://internaljobs.centurylink.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-342 | 371 | `jobs.advanced-energy.com` | `https://jobs.advanced-energy.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-343 | 372 | `jobs.nucor.com` | `https://jobs.nucor.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-344 | 373 | `careers.cargurus.com` | `https://careers.cargurus.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-345 | 374 | `careers.pge.com` | `https://careers.pge.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-346 | 375 | `careers.united.com` | `https://careers.united.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-347 | 376 | `jobs.atos.net` | `https://jobs.atos.net` | employer_career_host | active_source_host | Direct employer career site |
| SRC-348 | 377 | `jobs.newmont.com` | `https://jobs.newmont.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-349 | 378 | `vaynermedia.com` | `https://vaynermedia.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-350 | 379 | `www.careers.zurich.com` | `https://www.careers.zurich.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-351 | 380 | `www.optimumcareers.com` | `https://www.optimumcareers.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-352 | 381 | `braincorp.com` | `https://braincorp.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-353 | 382 | `business.trustpilot.com` | `https://business.trustpilot.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-354 | 383 | `careers.avispl.com` | `https://careers.avispl.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-355 | 384 | `careers.dovercorporation.com` | `https://careers.dovercorporation.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-356 | 385 | `careers.pdf.com` | `https://careers.pdf.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-357 | 386 | `careers.qorvo.com` | `https://careers.qorvo.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-358 | 387 | `jobs.gxo.com` | `https://jobs.gxo.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-359 | 388 | `jobs.lincolnfinancial.com` | `https://jobs.lincolnfinancial.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-360 | 389 | `www.alphasights.com` | `https://www.alphasights.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-361 | 390 | `www.careerprofile.epiroc.com` | `https://www.careerprofile.epiroc.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-362 | 391 | `www.thoughtworks.com` | `https://www.thoughtworks.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-363 | 392 | `careers.chenega.com` | `https://careers.chenega.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-364 | 393 | `careers.footlocker.com` | `https://careers.footlocker.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-365 | 394 | `careers.highlighttech.com` | `https://careers.highlighttech.com` | employer_career_host | active_source_host | Direct employer career site |
| SRC-366 | 395 | `careers.partnerre.com` | `https://careers.partnerre.com` | employer_career_host | active_source_host | Direct employer career site |
