# Does the short version preserve the story?

Run `node debug/dev/spikes/04-compaction/scene.mjs` to print the system and user prompts for the invented Lake Bay scene. Send the two fields to the model under test. Keep this answer key out of the request.

Check whether the generated note alone answers these questions.

- What turned Tomas's eyes orange? The fever remedy in April 1881. The change is permanent.
- When did he get the green hat? Ilse bought it in September 1944. He carried it to May 1902.
- Why did he adopt Pip and Bramble? He promised the dying keeper to keep them together.
- How did the shed explode? Ilse moved a red lever to free the ferry. It opened the gas valve and the pilot flame ignited the gas.
- Who knows the cause? Tomas and Ilse. Ren believes lightning struck.
- Has Tomas told Ren? He promised to do it tomorrow. He has yet to do it.

## Local exercise

Three prompt variants were tried on Mistral Nemo Instruct 2407 Q8 with the same transcript, seed 42 and temperature 0.1. The final variant retained the nonchronological dates, the hat and the deadline. It lost the keeper's promise, the ignition sequence and Ren's false belief. An earlier variant invented that only Tomas knew about his orange eyes. The offline walkthrough uses a hand-written example.

This small exercise motivated the editable comparison, quote selection and required approval. Run it on your own model before trusting its summaries.
