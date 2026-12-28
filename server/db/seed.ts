import {
  draftSubmissionSchema,
  submitSubmissionSchema,
} from "@shared/submission";
import { createDb } from "./client";
import { coAuthors, submissions } from "./schema";

const amara = {
  firstName: "Amara",
  lastName: "Okafor",
  email: "amara.okafor@example.edu",
  affiliation: "University of Lagos",
};
// Amara moved: co-author search should suggest only the newer affiliation.
const amaraNow = { ...amara, affiliation: "University of Cape Town" };
const zoe = {
  firstName: "Zoë",
  lastName: "Lindqvist",
  email: "zoe.lindqvist@example.edu",
  affiliation: "Uppsala University",
};
const daniel = {
  firstName: "Daniel",
  lastName: "Reyes",
  email: "daniel.reyes@example.org",
  affiliation: "Institute for Open Science",
};
const priya = {
  firstName: "Priya",
  lastName: "Nair",
  email: "priya.nair@example.edu",
  affiliation: null,
};
const kenji = {
  firstName: "Kenji",
  lastName: "Mori",
  email: "kenji.mori@example.edu",
  affiliation: "Kyoto University",
};

// Oldest first, so manuscript numbers rise with the created date.
// `created` and `updated` are days before the seed runs.
const samples = [
  {
    created: 320,
    updated: 210,
    statusCode: "PUBLISHED",
    typeCode: "ARTICLE",
    title: "Long-Term Effects of Urban Tree Cover on Summer Heat",
    doiSuffix: "urban-heat.2026.01",
    abstract:
      "We combine twenty years of satellite imagery with street-level sensors to measure how tree cover changes summer temperatures in twelve cities.",
    coAuthors: [amara, daniel],
  },
  {
    created: 290,
    updated: 180,
    statusCode: "PUBLISHED",
    typeCode: "DATASET",
    title: "Coastal Water Quality Measurements, 2015-2025",
    doiSuffix: "coastal-water.v1",
    abstract:
      "Monthly readings of temperature, salinity and dissolved oxygen from 48 coastal stations, with calibration notes for every instrument.",
    coAuthors: [zoe],
  },
  {
    created: 250,
    updated: 120,
    statusCode: "PUBLISHED",
    typeCode: "SOFTWARE",
    title: "OpenTranscribe: Speech Alignment for Low-Resource Languages",
    doiSuffix: "opentranscribe.1.0",
    abstract:
      "OpenTranscribe aligns field recordings with written transcripts and needs less than one hour of labelled speech for a new language.",
    coAuthors: [],
  },
  {
    created: 215,
    updated: 95,
    statusCode: "UNDER_REVIEW",
    typeCode: "ARTICLE",
    title: "Peer Review Turnaround Across Open Access Journals",
    doiSuffix: "review-times.2026",
    abstract:
      "An analysis of 9,400 review histories shows which editorial practices are linked to faster decisions without shorter reviews.",
    coAuthors: [daniel, priya],
  },
  {
    created: 180,
    updated: 82,
    statusCode: "SUBMITTED",
    typeCode: "PREPRINT",
    title: "Soil Microbes Recover Within Five Years of Reforestation",
    doiSuffix: "soil-microbes.pre",
    abstract:
      "Sampling 60 reforested plots, we find that microbial diversity returns to nearby forest levels far sooner than plant diversity.",
    coAuthors: [amara],
  },
  {
    created: 160,
    updated: 71,
    statusCode: "REVISE",
    typeCode: "ARTICLE",
    title: "Étude of River Sediment After Dam Removal",
    doiSuffix: "river-sediment.03",
    abstract:
      "Three dam removals are followed for six years to describe how sediment moves downstream and where it settles.",
    coAuthors: [zoe, kenji],
  },
  {
    created: 140,
    updated: 64,
    statusCode: "UNSUBMITTED",
    typeCode: "DATASET",
    title: "Handwritten Weather Diaries, 1850-1900",
    doiSuffix: null,
    abstract: "Digitised pages from",
    coAuthors: [],
  },
  {
    created: 118,
    updated: 45,
    statusCode: "UNDER_REVIEW",
    typeCode: "SOFTWARE",
    title: "FieldNotes: Offline Data Collection for Ecologists",
    doiSuffix: "fieldnotes.2.1",
    abstract:
      "FieldNotes stores observations on a phone without a connection and merges them safely when several people return from the field.",
    coAuthors: [kenji],
  },
  {
    created: 96,
    updated: 33,
    statusCode: "PUBLISHED",
    typeCode: "PREPRINT",
    title: "Reading Comprehension in Bilingual Classrooms",
    doiSuffix: "bilingual-reading.01",
    abstract:
      "A two-year study of 31 classrooms compares reading outcomes for pupils taught in one language and in two.",
    coAuthors: [priya],
  },
  {
    created: 80,
    updated: 26,
    statusCode: "SUBMITTED",
    typeCode: "ARTICLE",
    title: "Cutting Lab Energy Use by 40% With Shared Freezers",
    doiSuffix: "lab-energy.2026",
    abstract:
      "Four universities pooled their cold storage. We report the energy saved, the costs and the problems that came up in the first year.",
    coAuthors: [daniel, zoe],
  },
  {
    created: 66,
    updated: 21,
    statusCode: "REVISE",
    typeCode: "DATASET",
    title: "Annotated Bird Calls From Tropical Wetlands",
    doiSuffix: "bird-calls.v2",
    abstract:
      "More than 18,000 labelled recordings of 212 species, checked by two experts, for training and testing sound recognition models.",
    coAuthors: [],
  },
  {
    created: 52,
    updated: 17,
    statusCode: "UNDER_REVIEW",
    typeCode: "PREPRINT",
    title: "Do Preregistered Studies Report Smaller Effects?",
    doiSuffix: "prereg-effects",
    abstract:
      "We match 480 preregistered psychology studies with similar unregistered ones and compare the effect sizes they report.",
    coAuthors: [priya, daniel],
  },
  {
    created: 41,
    updated: 12,
    statusCode: "SUBMITTED",
    typeCode: "SOFTWARE",
    title: "CiteCheck: Finding Retracted Papers in Reference Lists",
    doiSuffix: "citecheck.0.9",
    abstract:
      "CiteCheck compares a manuscript's references with public retraction records and explains each match to the author.",
    coAuthors: [],
  },
  {
    created: 30,
    updated: 9,
    statusCode: "UNSUBMITTED",
    typeCode: "ARTICLE",
    title: "Community Mapping of Flood Risk",
    doiSuffix: "flood-mapping.draft",
    abstract: null,
    // Half-filled, which only a draft may have.
    coAuthors: [{ firstName: "Lena", email: "" }],
  },
  {
    created: 19,
    updated: 5,
    statusCode: "SUBMITTED",
    typeCode: "ARTICLE",
    title: "Drought-Resistant Sorghum in Smallholder Farms",
    doiSuffix: "sorghum.2026.04",
    abstract:
      "Yields from 140 farms over three dry seasons show where drought-resistant sorghum helps and where soil matters more.",
    coAuthors: [amaraNow, kenji],
  },
  {
    created: 11,
    updated: 3,
    statusCode: "REVISE",
    typeCode: "PREPRINT",
    title: "Measuring Trust in Automated Translation",
    doiSuffix: "mt-trust.pre2",
    abstract:
      "In a study with 260 readers, we test how confidence labels change the way people use machine-translated health advice.",
    coAuthors: [zoe],
  },
  {
    created: 4,
    updated: 1,
    statusCode: "UNSUBMITTED",
    typeCode: "SOFTWARE",
    title: "A Toolkit for Reproducible Figures",
    doiSuffix: null,
    abstract: null,
    coAuthors: [daniel],
  },
  {
    created: 0.1,
    updated: 0.1,
    statusCode: "UNSUBMITTED",
    typeCode: null,
    title: null,
    doiSuffix: null,
    abstract: null,
    coAuthors: [],
  },
];

const DAY_MS = 24 * 60 * 60 * 1000;
const now = Date.now();
const daysAgo = (days: number) => new Date(now - days * DAY_MS).toISOString();

const db = createDb("local.db");

if (db.select().from(submissions).limit(1).get()) {
  console.error(
    "The database already has submissions, so nothing was added. To start over, delete local.db, then run db:migrate and db:seed.",
  );
  process.exit(1);
}

db.transaction((tx) => {
  for (const { created, updated, statusCode, ...fields } of samples) {
    // Use the real rules, so sample data can't be something the app would reject.
    const schema =
      statusCode === "UNSUBMITTED"
        ? draftSubmissionSchema
        : submitSubmissionSchema;
    const { coAuthors: people, ...values } = schema.parse(fields);

    const { id } = tx
      .insert(submissions)
      .values({
        ...values,
        statusCode,
        createdAt: daysAgo(created),
        updatedAt: daysAgo(updated),
      })
      .returning({ id: submissions.id })
      .get();
    for (const person of people) {
      tx.insert(coAuthors)
        .values({ ...person, submissionId: id })
        .run();
    }
  }
});

console.log(`Added ${samples.length} sample submissions.`);
