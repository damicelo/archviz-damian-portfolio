# Archviz Damian — project quote test branch

**Preview only. Do not merge until the owner approves.** No production settings, Google verification, sitemap or existing metadata changed. The new form is intentionally `noindex` and no submissions are transmitted automatically in this branch.

## Test
Open `/quote/?lang=de&service=resort` on the preview deployment. Language parameters: en, de, sl, hr. Service parameters: exterior, interior, combined, resort, modular, motion, parcel. Country parameters: DE, AT, SI, HR. The language switch preserves all entered values. Test submit: local summary only, plus copy and an explicit email draft for the visitor to review and send.

## Email delivery before production
1. Owner creates a verified Formspree form with notifications addressed to damijan.koprivc@gmail.com. Review provider data processing and retention, anti-spam settings, restricted domain, and applicable privacy information before using real client data.
2. Set `FORM_ENDPOINT` in quote/index.html to the exact provider URL, `https://formspree.io/f/<form-id>`. This is a public form ID, not an API secret. Live submission is allowed only on archvizdamian.com or www.archvizdamian.com; every other host and ?preview=1 stays in demo mode.
3. After the owner approves activation and controlled deployment, submit a test inquiry with synthetic contact details, verify receipt and reply-to in Gmail, check validation and the success/error paths. The current email draft is user-initiated and requires an installed email app; it does not send automatically.
4. Enable spam protection at provider level and add the reviewed privacy information prominently before enabling automatic submissions.
5. No direct file upload; visitors may provide a link to shared documentation instead.
References: https://help.formspree.io/articles/building-your-form/submit-forms-with-javascript-ajax

## Review scope
Homepages EN/SL/HR have direct quote CTAs, and all four service pages link with an appropriate service preselected. Existing project images, text sections and SEO files are retained. The form additionally supports German without adding an entire German portfolio translation.
