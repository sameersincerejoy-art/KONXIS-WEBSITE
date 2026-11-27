# Konxis website update

Copy these files into the existing Konxis project. Keep each supplied file in the path shown in the handoff.

## Test locally

Use Node.js 22 or newer. From the project root, start the Worker in local preview mode.

```sh
npx wrangler@4 dev --var KONXIS_PREVIEW:true
```

Open the localhost URL printed by Wrangler. Check both homepage buttons, the case study PDFs, and the enquiry form on Contact and both new service pages. Use sample data. A valid submission shows a preview confirmation and sends no email.

For a static visual preview, run `python -m http.server 8000 --directory public`. The pages and email link work in this mode. The direct form requires the Worker.

## Configure enquiry email

The Worker posts validated enquiries to Resend. Set `RESEND_API_KEY` as a Cloudflare Worker secret and `ENQUIRY_FROM` to an address on your verified Resend sending domain. `ENQUIRY_TO` is optional and defaults to `consult@konxis.com`. The visitor’s email is set as the reply-to address.

Use the existing Worker name, routes and asset bindings when preparing a deployment. The included Wrangler configuration is sufficient for local preview. When merging it into production, select a rate-limit namespace ID that is unique in the Cloudflare account. Keep `/api/enquiry` routed through the Worker. The Worker needs the `ENQUIRY_RATE_LIMITER` binding for live delivery. Review the updated privacy copy against the production setup.

## Campaigns

The two service pages have canonical URLs and share metadata. Add campaign parameters to links sent from LinkedIn or outreach. Use campaign labels only.

- Failure analysis link: `/mechanical-failure-analysis.html?utm_source=linkedin&utm_medium=organic_social&utm_campaign=bracket_fatigue`
- FEA review link: `/fea-model-review.html?utm_source=linkedin&utm_medium=organic_social&utm_campaign=model_review`

Enquiry emails include the service and campaign labels where available. In your enquiry tracker, record the source, service, date and outcome. Count received enquiries and separately mark conversations that fit Konxis’s scope. Compare the two counts by campaign before spending on ads.

### LinkedIn drafts

**Mechanical failure analysis**

How can a bracket pass a static strength check and still crack in service?

In our literature-informed reconstruction, the question comes down to repeated loading, the shape of the bracket root and the surface condition. The study shows how those factors can change which redesign is worth testing. Read the investigation and see how we approach failure analysis.

**FEA model review**

Two models of the same part can give very different answers. Which result should guide the design decision?

Start with the inputs that could explain the gap, such as how the part is constrained, which loads it sees, and how contact is represented. Here’s what an independent review looks at before you rely on the result.
