# run-ai-app

The source deployed as the **`run-ai-app`** edge function on the live project.
Users run the apps on their own provider keys (`credentials.ts`); the
platform key is never used for a customer's run.

`../_run-ai-app-credits` is a version that also charges credits from the
`credits` schema. That schema, and its migrations
(`20260924000000`–`20260924000002`, `20261011120000`), are not applied on
the live project, so deploying it there would refuse every run with
`500 CREDIT_BALANCE_UNAVAILABLE`. The owner chose to keep the apps free of
credit charges, so it is kept for reference only; its folder name starts
with `_`, so the Supabase CLI never deploys it.

`getAppConfig` (`app-configs.ts`) resolves a slug the app library sends to,
in order,

1. its own specialized config,
2. the tuned config of the converted app it aliases
   (`converted-app-aliases.ts`), or
3. the Awesome LLM fallback prompt built from its catalog entry
   (`awesome-llm-fallbacks.ts`), on `gpt-4o-mini` like every other config.

Before this, v51 only knew the 96 pre-rebrand slugs, so 96 of the 100
Awesome LLM apps that open in the runner answered "Demo mode".

Deploy (verify_jwt is off in supabase/config.toml, as it is live):

```bash
npx supabase@2 functions deploy run-ai-app --project-ref bzxohkrxcwodllketcpz --use-api
```
