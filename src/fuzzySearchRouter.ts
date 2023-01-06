import express, { Request, Response } from "express";
import { getTypesenseClient } from "./search/typesense";

const router = express.Router();
const typesenseClient = getTypesenseClient();

router.post("/search", (req: Request, res: Response) => {
  const query = req.body.query;
  console.log("incoming query: ", query);
  let searchParams = {
    q: query,
    query_by: "title, topic, subTopic, tag",
  };

  typesenseClient
    .collections("links")
    .documents()
    .search(searchParams)
    .then((result) => {
      // console.log("fuzzy search results: ", result);
      const hits = result.hits;
      if (hits) {
        const links = hits.map((hit) => hit.document);
        console.log("fuzzy search links: ", links);
        res.status(200).send(JSON.stringify(links));
      } else {
        res.status(200).send("No links found.");
      }
    })
    .catch((err) => {
      console.log("error while fuzzy search: ", err);
    });
});
