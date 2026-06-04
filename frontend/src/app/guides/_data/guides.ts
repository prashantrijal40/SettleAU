// Editorial guides for newcomers settling in Australia.
//
// Each guide is original long-form content rendered server-side (see
// app/guides/[slug]/page.tsx) so it is fully crawlable and indexable. Bodies are
// authored in Markdown and rendered with react-markdown. Keep facts general and
// point to official government sources for figures that change (tax rates, wages,
// super %) so the content never goes stale and stays accurate for YMYL topics.

export type GuideFaq = { q: string; a: string };

export type Guide = {
    slug: string;
    title: string;
    /** Used for <meta description>, OG, and the hub card. ~150 chars. */
    description: string;
    category: string;
    /** Short emoji used on hub cards / hero. */
    emoji: string;
    /** ISO date — drives "Last updated" and Article structured data. */
    updated: string;
    /** One–two sentence hero standfirst. */
    standfirst: string;
    body: string;
    faqs: GuideFaq[];
};

export const GUIDES: Guide[] = [
    {
        slug: 'how-to-get-a-tax-file-number-tfn',
        title: 'How to Get a Tax File Number (TFN) in Australia',
        description:
            'A step-by-step guide to applying for a free Tax File Number (TFN) in Australia — who needs one, how to apply, and why you need it before you start work.',
        category: 'Money & Tax',
        emoji: '🧾',
        updated: '2026-05-01',
        standfirst:
            'A Tax File Number is your personal reference with the Australian Taxation Office. It is free, you only ever need one, and you should apply as soon as you can legally work.',
        body: `
## What is a Tax File Number?

A **Tax File Number (TFN)** is a unique nine-digit number issued by the **Australian Taxation Office (ATO)**. It identifies you in Australia's tax and superannuation systems. You keep the same TFN for life — even if you change your name, job, or address, or move overseas and come back.

You do not legally *have* to have a TFN, but without one you will be taxed at the highest marginal rate on every dollar you earn, you cannot lodge a tax return easily, and you cannot access government benefits. For anyone planning to work, getting a TFN is one of the first things to do.

## Who can apply

The way you apply depends on your situation:

- **Foreign passport holders, permanent migrants and temporary visitors** with a valid visa that allows work usually apply online through the ATO using the Individual Auto-registration (IAR) system.
- **Australian citizens and residents** can apply online, at a participating Australia Post outlet, or through Services Australia.

You can only apply once you are physically in Australia (for most visa holders) and your visa is active.

## How to apply, step by step

1. **Gather your documents.** You will generally need your **passport** and your **visa details**. The ATO matches your application against your visa records held by the Department of Home Affairs.
2. **Apply online for free** at the official ATO website, [ato.gov.au](https://www.ato.gov.au). Search for "apply for a TFN". **Never pay a third-party site** — applying directly with the ATO is always free.
3. **Use an Australian postal address.** Your TFN is posted to you, so use an address where you will be living for the next month.
4. **Wait up to 28 days.** The ATO says it can take up to 28 days to process and post your TFN. You do not need to call to follow up before then.

> A TFN is **free**. If a website asks you to pay a fee to "get your TFN fast", it is a third-party reseller, not the ATO. Apply directly and keep your money.

## What to do while you wait

You are allowed to **start working before your TFN arrives**. When you start a job, your employer gives you a *Tax File Number Declaration*. You have **28 days** to provide your TFN to your employer. If you do not, your employer must withhold tax at the top rate, and you would have to claim it back later.

## Keep your TFN private and safe

Your TFN is sensitive. Treat it like a bank PIN:

- Only ever give it to the **ATO**, your **employer** (after you start), your **bank** (so your interest is not over-taxed), your **super fund**, and your **registered tax agent**.
- **Never** post it publicly, send it in a chat with a stranger, or include it in a job application. A legitimate employer only needs it *after* you have accepted a role. If anyone on a marketplace or in a message asks for your TFN before you are hired, treat it as a red flag — see our note on [staying safe while job hunting](/guides/how-to-find-work-in-australia).

## Why your TFN matters for super and tax

Giving your TFN to your **superannuation fund** and **bank** means your super contributions and savings interest are taxed correctly instead of at the highest rate. At the end of each financial year (which runs **1 July to 30 June** in Australia), you use your TFN to lodge a tax return and claim back any tax you overpaid.

## Next steps

Once you have your TFN, you are ready to open a bank account and start working. Read our guides on [opening an Australian bank account](/guides/open-an-australian-bank-account) and [understanding your payslip and minimum wage](/guides/understanding-australian-payslips-and-minimum-wage), then [browse jobs on SettleAU](/?type=job).
`,
        faqs: [
            {
                q: 'How much does a TFN cost?',
                a: 'Nothing. Applying for a Tax File Number directly through the ATO is completely free. Avoid third-party websites that charge a fee.',
            },
            {
                q: 'How long does it take to get a TFN?',
                a: 'The ATO says it can take up to 28 days to process your application and post your TFN to your Australian address.',
            },
            {
                q: 'Can I work without a TFN?',
                a: 'Yes, you can start work, but you must give your employer your TFN within 28 days or you will be taxed at the highest rate until you do.',
            },
        ],
    },
    {
        slug: 'open-an-australian-bank-account',
        title: 'How to Open an Australian Bank Account as a Newcomer',
        description:
            'Everything newcomers need to open an Australian bank account — which documents you need, how to open one before you arrive, and how to avoid fees.',
        category: 'Banking',
        emoji: '🏦',
        updated: '2026-05-01',
        standfirst:
            'You will need an Australian bank account to get paid, pay rent, and set up your life. Many banks let you open one online before you even land.',
        body: `
## Why you need an Australian bank account

Employers in Australia pay wages by **direct deposit** into a bank account — cash-in-hand work is uncommon and often a sign of something wrong (see our [guide to finding work](/guides/how-to-find-work-in-australia)). Landlords and agents also expect rent by bank transfer. So opening an account is an early priority.

## The two accounts most people open

Australian banks usually offer two everyday products:

- **A transaction (everyday) account** — for your salary, rent, and day-to-day spending, with a debit card.
- **A savings account** — pays interest and helps you set money aside.

The big four banks are **CommBank, Westpac, ANZ and NAB**, but smaller banks, credit unions and digital banks often have **lower or no monthly fees**. Compare before you commit.

## Open before you arrive (the easy route)

Many Australian banks let **migrants and visa holders open an account online up to several months before arriving**. You provide your details online, your salary account is ready, and you simply visit a branch with your passport to collect your debit card and verify your identity after you land.

This is the smoothest option because, in the first weeks after arrival, banks usually accept just your **passport** as identification.

## Documents you will need

What you need depends on how long you have been in Australia:

- **Within the first 6 weeks of arrival:** usually just your **passport**.
- **After 6 weeks:** banks apply the **100-point identification check**. You combine documents to reach 100 points — for example a passport (often 70 points), plus secondary ID such as a debit/credit card, an Australian driver licence, or a utility bill with your name and address.

You will also generally be asked for:

- An **Australian residential address** (where you are staying).
- Your **Tax File Number** — optional, but giving it stops the bank withholding extra tax on any interest you earn. Read [how to get a TFN](/guides/how-to-get-a-tax-file-number-tfn).
- Your **visa details** in some cases.

## Watch out for fees

- Many transaction accounts waive the **monthly account fee** if you deposit a minimum amount each month (often your salary) — ask how to qualify.
- **Overseas ATM and card fees** can add up. Ask about fee-free ATM networks and foreign-transaction fees.
- Digital banks frequently offer **no monthly fees and no foreign-transaction fees**, which can suit newcomers.

## Setting up to get paid and pay rent

Once your account is open you will have a **BSB** (a six-digit bank-state-branch code) and an **account number**. Give these two numbers to your employer so they can pay your wages, and use them to set up rent payments. You can also link your card to a phone wallet for tap-and-go payments, which are used almost everywhere in Australia.

## Next steps

With a bank account and a [TFN](/guides/how-to-get-a-tax-file-number-tfn) sorted, you are ready to earn and rent. See our guides on [renting and your tenant rights](/guides/renting-in-australia-tenant-rights) and [finding work](/guides/how-to-find-work-in-australia).
`,
        faqs: [
            {
                q: 'Can I open an Australian bank account before I arrive?',
                a: 'Yes. Many Australian banks let migrants and visa holders open an account online before arrival, then verify identity with a passport at a branch after landing.',
            },
            {
                q: 'What ID do I need to open a bank account?',
                a: 'In your first six weeks in Australia, usually just your passport. After that, banks apply a 100-point ID check using a combination of documents.',
            },
            {
                q: 'Do I need a Tax File Number to open a bank account?',
                a: 'No, but providing your TFN prevents the bank from withholding extra tax on the interest your savings earn.',
            },
        ],
    },
    {
        slug: 'renting-in-australia-tenant-rights',
        title: 'Renting in Australia: Finding a Room and Knowing Your Rights',
        description:
            'How renting works in Australia for newcomers — bonds, leases, condition reports, your rights as a tenant, and how to avoid rental scams.',
        category: 'Housing',
        emoji: '🏠',
        updated: '2026-05-01',
        standfirst:
            'Whether you are renting a whole place or a room in a share house, knowing how bonds, leases and your tenant rights work protects your money and your home.',
        body: `
## Two ways most newcomers rent

1. **Renting a whole property** through a real-estate agent or private landlord — you sign a formal lease and are responsible for the place.
2. **Renting a room in a share house** — usually faster, cheaper, and more flexible, and the most common starting point for newcomers. You can [find rooms on SettleAU](/?type=room) and message the person directly.

## Understanding the bond

A **bond** (also called a rental or security deposit) is money you pay at the start, refunded at the end if the property is left in good condition. Key points:

- The bond is commonly around **four weeks' rent**.
- In every Australian state and territory, the bond must be **lodged with a government bond authority** (for example, the RTBA in Victoria, NSW Fair Trading's Rental Bonds Online, or the RTA in Queensland) — **not kept in the landlord's pocket**.
- You should receive a **receipt and a lodgement confirmation**. If you do not, ask for one.

## The lease (tenancy agreement)

Most rentals use a written **residential tenancy agreement**. Read it before signing and check:

- The **rent amount and how often** it is paid (weekly or fortnightly is normal).
- The **length of the lease** (a fixed term such as 6 or 12 months, or periodic/month-to-month).
- **Who pays for utilities** — electricity, gas, water, internet.
- Rules on **notice periods** for ending the lease.

Even in a share house with a casual arrangement, get the key terms **in writing** (rent, bond, notice, what is included).

## The condition report — protect your bond

At move-in you should get a **condition report** describing the state of the property. **Fill it in carefully, take dated photos**, and return it. This is your evidence at the end of the tenancy if there is any dispute over the bond. Skipping this is the most common way newcomers lose their bond.

## Your rights as a tenant

Tenancy law is set by **each state and territory**, but across Australia tenants generally have the right to:

- A home that is **safe and in reasonable repair**.
- **Quiet enjoyment** — the landlord must give proper **notice before entering** (commonly 24–48 hours, except emergencies).
- **Protection from unfair eviction** — the landlord must follow legal notice periods and process.
- Have their **bond returned** unless there is a legitimate claim.

Your state's consumer-affairs or fair-trading body (and free tenant advice services) can help if something goes wrong. Search for the residential tenancies authority in your state.

## How to avoid rental scams

Rental scams target newcomers who are arranging housing from overseas. Protect yourself:

- **Never pay a bond or rent before inspecting** the property in person or via a trusted live video walkthrough.
- Be suspicious of prices **well below market**, landlords who are "overseas and can't show you", or pressure to **pay quickly** via gift cards or untraceable transfers.
- **Verify the person.** On SettleAU you message the lister in-app, so you do not have to share your phone number until you are comfortable.
- Trust your instincts — if it feels off, walk away.

## Next steps

Set up an [Australian bank account](/guides/open-an-australian-bank-account) for paying rent, then [browse available rooms](/?type=room). If you are also job hunting, see [how to find work](/guides/how-to-find-work-in-australia).
`,
        faqs: [
            {
                q: 'How much is a rental bond in Australia?',
                a: 'A bond is commonly about four weeks’ rent and must be lodged with a government bond authority in your state or territory, not held by the landlord.',
            },
            {
                q: 'How do I avoid rental scams as a newcomer?',
                a: 'Never pay a bond or rent before inspecting the property in person or by trusted video, avoid below-market "too good to be true" listings, and verify who you are dealing with.',
            },
            {
                q: 'Do I get my bond back?',
                a: 'Yes, if you leave the property in good condition and meet the lease terms. A detailed move-in condition report with photos is your best protection.',
            },
        ],
    },
    {
        slug: 'medicare-and-health-cover-for-newcomers',
        title: 'Medicare and Health Cover for New Arrivals in Australia',
        description:
            'Who can access Medicare in Australia, what it covers, Reciprocal Health Care Agreements, and the health insurance options for students and temporary visa holders.',
        category: 'Health',
        emoji: '🩺',
        updated: '2026-05-01',
        standfirst:
            'Australia’s public health system, Medicare, covers many medical costs — but eligibility depends on your visa. Here is how to know what you are entitled to.',
        body: `
## What is Medicare?

**Medicare** is Australia's public health insurance scheme. It helps cover the cost of seeing doctors (GPs), public hospital treatment, and some prescription medicines through the Pharmaceutical Benefits Scheme. It is run by **Services Australia**.

> This guide is general information, not medical or migration advice. Always confirm your own eligibility with Services Australia at [servicesaustralia.gov.au](https://www.servicesaustralia.gov.au).

## Who can enrol in Medicare

You can generally enrol in Medicare if you are:

- An **Australian or New Zealand citizen**, or
- A **permanent resident** (or have applied for permanent residency, in many cases), or
- A citizen of a country that has a **Reciprocal Health Care Agreement (RHCA)** with Australia.

**Many temporary visa holders — including most international students and many working-holiday and temporary-work visa holders — are *not* eligible for Medicare** and need private health cover instead (see below).

## Reciprocal Health Care Agreements (RHCA)

Australia has **Reciprocal Health Care Agreements** with a number of countries. If you are a citizen of an RHCA country and are visiting, you may be entitled to **medically necessary care** while in Australia. The countries and the exact cover vary, so check the current list on the Services Australia website and **enrol** to receive a Medicare card.

## How to enrol in Medicare

1. Arrive in Australia and make sure your visa is active.
2. Complete the **Medicare enrolment form** from Services Australia, with your **passport, visa, and supporting documents** (proof of RHCA citizenship if relevant).
3. Submit it at a **Services Australia service centre** or as instructed online.
4. You will receive a **Medicare card**. Carry the number — you give it when you see a doctor.

## Bulk billing and out-of-pocket costs

Some doctors **"bulk bill"**, meaning they charge Medicare directly and you pay nothing for the consultation. Others charge a fee and Medicare refunds part of it, leaving a **"gap"** you pay yourself. Always ask **"do you bulk bill?"** when booking if cost matters.

## If you are not eligible for Medicare

If your visa does not give you Medicare access, you will usually need private cover:

- **Overseas Student Health Cover (OSHC)** is mandatory for most **student visa** holders for the length of the visa.
- **Overseas Visitor Health Cover (OVHC)** suits many **temporary workers and visitors**.

These are often a **visa condition**, so check your visa grant letter. Without cover, a hospital visit can be very expensive.

## In an emergency

For a life-threatening emergency anywhere in Australia, call **000** (triple zero) for ambulance, police or fire. Public hospital emergency departments treat genuine emergencies regardless of your cover, but you may be billed afterwards if you are not eligible for Medicare.

## Next steps

Sorting health cover early gives you peace of mind. While you settle in, you may also want to read about [getting a TFN](/guides/how-to-get-a-tax-file-number-tfn) and [finding work](/guides/how-to-find-work-in-australia).
`,
        faqs: [
            {
                q: 'Can international students get Medicare?',
                a: 'Usually no. Most student visa holders are not eligible for Medicare and must hold Overseas Student Health Cover (OSHC) instead, which is a visa condition.',
            },
            {
                q: 'What is a Reciprocal Health Care Agreement?',
                a: 'It is an agreement between Australia and certain countries that lets their citizens access medically necessary care while in Australia. Check the current country list with Services Australia.',
            },
            {
                q: 'What number do I call in an emergency?',
                a: 'Call 000 (triple zero) anywhere in Australia for ambulance, police or fire in a life-threatening emergency.',
            },
        ],
    },
    {
        slug: 'understanding-australian-payslips-and-minimum-wage',
        title: 'Your Australian Payslip, Tax and Minimum Wage Explained',
        description:
            'Understand your Australian payslip — gross vs net pay, PAYG tax, superannuation, casual loading, penalty rates, and where to check the current minimum wage.',
        category: 'Work',
        emoji: '💵',
        updated: '2026-05-01',
        standfirst:
            'Reading your payslip helps you check you are being paid correctly. Here is what every line means and where to find Australia’s current minimum wage.',
        body: `
## Australia has a strong pay safety net

Australia sets **legal minimum pay rates** through the **Fair Work system**. There is a **national minimum wage**, and most jobs are also covered by an **award** — an industry or occupation document that sets minimum rates, casual loading, overtime and penalty rates.

> Minimum wage and award rates are **reviewed every year, with changes usually from 1 July**. Always check the **current** figures at the official **Fair Work Ombudsman** site, [fairwork.gov.au](https://www.fairwork.gov.au), and use its Pay Calculator.

## Gross pay vs net pay

- **Gross pay** is your total earnings before anything is taken out.
- **Net pay** ("take-home pay") is what lands in your bank account after tax.

## PAYG tax withholding

Your employer withholds income tax from each pay and sends it to the **ATO** on your behalf. This is called **Pay As You Go (PAYG) withholding**. After the financial year ends on **30 June**, you lodge a **tax return** and either get a refund or pay any difference. Giving your employer your [Tax File Number](/guides/how-to-get-a-tax-file-number-tfn) ensures you are taxed at the correct rate instead of the top rate.

## Superannuation ("super")

**Superannuation** is compulsory retirement savings. Your employer must pay a percentage of your earnings **on top of your wage** into a super fund for you — this is the **Super Guarantee**.

- The super rate **increases over time**, so check the current percentage at [ato.gov.au](https://www.ato.gov.au).
- Super should appear on your payslip. **Check it is actually being paid** into your fund — unpaid super is a common form of underpayment.
- When you leave Australia permanently, some temporary visa holders can claim their super back as a **Departing Australia Superannuation Payment (DASP)**.

## Casual loading and penalty rates

- **Casual employees** usually get a **casual loading** (commonly around **25%**) on top of the base rate, because they do not get paid leave.
- **Penalty rates** are higher rates for **weekends, public holidays, late nights or overtime** in many awards.

These are why a casual hospitality or retail shift on a Sunday can pay noticeably more per hour.

## What a payslip must show

By law, your payslip should include details such as:

- Employer and your name,
- The **pay period** and date,
- **Gross and net** amounts,
- **Hours worked and the hourly rate** (for hourly staff),
- **Tax withheld**, and
- **Superannuation** contributions.

Keep your payslips — they are evidence if you ever need to query your pay.

## What to do if you think you are underpaid

Underpayment of newcomers does happen. If your pay looks wrong:

1. Use the **Fair Work Pay Calculator** to check the correct rate for your role and award.
2. Raise it politely with your employer — it may be an error.
3. If it is not resolved, the **Fair Work Ombudsman** offers free, confidential help and can act regardless of your visa status. Being on a temporary visa does **not** remove your right to be paid correctly.

## Next steps

Know your rights before you start a role. Read [how to find work in Australia](/guides/how-to-find-work-in-australia) and make sure your [TFN](/guides/how-to-get-a-tax-file-number-tfn) and [bank account](/guides/open-an-australian-bank-account) are ready so you get paid correctly.
`,
        faqs: [
            {
                q: 'What is the minimum wage in Australia?',
                a: 'Australia has a national minimum wage plus award rates, reviewed each year with changes usually from 1 July. Check the current figure on the Fair Work Ombudsman website.',
            },
            {
                q: 'What is superannuation?',
                a: 'Superannuation is compulsory retirement savings your employer pays on top of your wage into a super fund. Check it appears on your payslip and is actually paid.',
            },
            {
                q: 'What can I do if I am being underpaid?',
                a: 'Check the correct rate with the Fair Work Pay Calculator, raise it with your employer, and if unresolved contact the Fair Work Ombudsman — your visa status does not affect your right to correct pay.',
            },
        ],
    },
    {
        slug: 'how-to-find-work-in-australia',
        title: 'How to Find Work in Australia: A Newcomer’s Guide',
        description:
            'Practical steps to find a job in Australia as a newcomer — writing an Australian-style resume, where to look, your right to work, and how to avoid dodgy employers.',
        category: 'Work',
        emoji: '💼',
        updated: '2026-05-01',
        standfirst:
            'From your first casual shift to a career role, here is how to find work in Australia, present yourself well, and steer clear of jobs that break the rules.',
        body: `
## First, check what your visa allows

Different visas come with **different work rights** — some allow unlimited work, some cap your hours (for example, many student visas limit fortnightly hours while your course is in session), and some are tied to a specific employer or region. **Check the conditions on your visa grant** before you accept work, because working beyond your conditions can put your visa at risk.

## Write an Australian-style resume

Australian employers expect a clear, achievement-focused resume:

- **Two to three pages** is fine. Lead with a short summary, then experience (most recent first), skills, and education.
- **Focus on results**, not just duties — what you achieved, with numbers where you can.
- Include any **Australian qualifications, tickets or checks** relevant to the role (for example a White Card for construction, an RSA for serving alcohol, or a Working with Children Check). Many entry-level roles require these.
- You do **not** need to include a photo, your date of birth, marital status, or religion — leaving them off is normal and helps avoid bias.
- Add a short, tailored **cover letter** for each application.

## Where to look for jobs

- **SettleAU** — [browse local jobs](/?type=job) posted by employers near you, and message them in-app. Great for casual, hospitality, construction, care, and entry-level roles.
- **Large job boards** and company career pages for professional roles.
- **Local and community networks** — many casual jobs are filled by word of mouth, so tell people you are looking.
- **Regional and seasonal work** (for example farm and harvest work) is widely available and, for some working-holiday visa holders, can count toward a visa extension. Check the official requirements before relying on this.

If you want to advertise a role yourself, you can [post a job ad on SettleAU](/post) in a few minutes.

## Prepare for interviews

- Be **on time** (aim for 5–10 minutes early) and dress appropriately for the industry.
- Australian workplaces are usually **friendly but direct** — a polite, confident, straightforward manner works well.
- Have **referees** ready (previous managers who can vouch for you), and bring copies of your tickets/checks.

## Know your rights — and the red flags

You have the **same workplace rights as everyone else**, whatever your visa. Be cautious of employers who:

- Offer **cash in hand** to avoid tax and super — this often hides underpayment and can leave you with no record of work.
- Ask you to pay **upfront fees** for a job, "training", or to "secure" a role.
- Pressure you to hand over your **passport, TFN or banking logins** before you are hired. A genuine employer only needs your [TFN](/guides/how-to-get-a-tax-file-number-tfn) *after* you start.
- Pay **below the legal minimum** — check rates in our [payslip and minimum wage guide](/guides/understanding-australian-payslips-and-minimum-wage).

The **Fair Work Ombudsman** offers free help and protects all workers, including those on temporary visas.

## Stay safe on marketplaces

When you find a role through an online listing:

- Keep conversations **in-app** until you trust the employer — on SettleAU you do not need to share your phone number to apply.
- **Meet in a public or professional setting** for first meetings where possible.
- Never send money to "apply".

## Next steps

Get the basics ready so you can start fast: a [Tax File Number](/guides/how-to-get-a-tax-file-number-tfn), an [Australian bank account](/guides/open-an-australian-bank-account), and somewhere to live — see [renting and your tenant rights](/guides/renting-in-australia-tenant-rights). Then [browse jobs on SettleAU](/?type=job).
`,
        faqs: [
            {
                q: 'Can I work on a student visa in Australia?',
                a: 'Many student visas allow limited work with a cap on fortnightly hours while your course is in session. Always check the specific conditions on your visa grant.',
            },
            {
                q: 'Is cash-in-hand work a good idea?',
                a: 'Usually not. Cash-in-hand work often hides underpayment, leaves no record of your employment, and can mean no superannuation. Insist on being paid properly into a bank account.',
            },
            {
                q: 'Do I have workplace rights on a temporary visa?',
                a: 'Yes. All workers in Australia, including those on temporary visas, are entitled to at least the legal minimum pay and conditions, and the Fair Work Ombudsman can help for free.',
            },
        ],
    },
    {
        slug: 'how-to-get-an-australian-driver-licence',
        title: 'How to Get an Australian Driver Licence',
        description:
            'How to drive in Australia as a newcomer — using your overseas licence, when you must convert to a local licence, and how to get one in your state or territory.',
        category: 'Transport',
        emoji: '🚗',
        updated: '2026-06-01',
        standfirst:
            'Australia drives on the left, and each state runs its own licensing. Here is how to keep driving legally when you arrive and how to get a local licence.',
        body: `
## Australia drives on the left

A reminder that matters from day one: in Australia you **drive on the left-hand side of the road**, and the driver sits on the right side of the car. Road rules are broadly similar across the country, but **each state and territory has its own road authority** and some of its own rules — so always check the authority for where you live.

## Can I drive on my overseas licence?

In most states, if you hold a **current overseas driver licence** you can drive on it for a period after arriving, as long as:

- The licence is **valid** and covers the class of vehicle you are driving, and
- It is in **English** — otherwise you must carry an official **English translation** or an **International Driving Permit (IDP)**.

How long you can use an overseas licence depends on **your visa and your state**. **Temporary visa holders** (such as students and working-holiday makers) can often keep using a valid overseas licence for their whole stay. **Permanent residents usually must convert to a local licence within a set time** of becoming a resident — commonly around **three months**, but confirm with your state.

> Always carry your licence (and translation or IDP if required) whenever you drive. Driving unlicensed or on an expired licence carries heavy penalties.

## Converting to a local licence

When you do need a local licence, the process depends on your **country of origin**:

- Licences from a number of **"recognised experienced driver" countries** can often be converted with little or no testing.
- From other countries you may need to pass a **knowledge (road rules) test**, an **eyesight test**, and sometimes a **practical driving test**.

### Typical steps

1. **Find your state or territory road authority** — for example Service NSW, VicRoads (Victoria), Transport and Main Roads (Queensland), or your local equivalent.
2. **Check the rules** for drivers from your country and for your visa type.
3. **Study the official road-rules handbook** for your state (free online) and **book any required tests**.
4. **Attend in person** with your **passport, visa, proof of address, and your overseas licence** (plus a translation or IDP if needed).
5. Pass the tests, pay the fee, and your local licence is issued.

## Good to know

- **Demerit points:** Australia uses a demerit-point system — serious or repeated offences can suspend your licence.
- **Everyday ID:** an Australian driver licence is the most common everyday photo ID and counts toward the [100-point ID check](/guides/open-an-australian-bank-account) used for things like banking.
- **No car yet?** Major cities have good public transport. You can [find jobs near you](/?type=job) and [rooms close to transport](/?type=room) on SettleAU.

## Next steps

Sort your [Tax File Number](/guides/how-to-get-a-tax-file-number-tfn) and [bank account](/guides/open-an-australian-bank-account) too. If a role needs a car or a specific licence class, check the listing details when you [search for work](/guides/how-to-find-work-in-australia).
`,
        faqs: [
            {
                q: 'Can I drive in Australia with my overseas licence?',
                a: 'Usually yes, if it is valid and in English (or carried with an official translation or International Driving Permit). How long depends on your visa and state; permanent residents typically must convert within a few months.',
            },
            {
                q: 'Do I have to pass a test to convert my licence?',
                a: 'It depends on your country of origin. Drivers from recognised countries often convert with little testing, while others may need knowledge, eyesight and practical tests.',
            },
            {
                q: 'Which side of the road does Australia drive on?',
                a: 'The left. The driver sits on the right-hand side of the vehicle.',
            },
        ],
    },
    {
        slug: 'getting-a-sim-card-and-internet-in-australia',
        title: 'Getting Connected: Mobile, Internet and SIM Cards in Australia',
        description:
            'A newcomer’s guide to getting a mobile SIM and home internet in Australia — prepaid vs postpaid, the ID you need, the main networks, and how the NBN works.',
        category: 'Living',
        emoji: '📱',
        updated: '2026-06-01',
        standfirst:
            'A phone number and internet are among your first tasks. Here is how SIM cards, mobile plans and the NBN work in Australia.',
        body: `
## Two things to sort: a SIM and home internet

When you arrive you will want a **mobile number** straight away, and — once you have somewhere to live — **home internet**. Here is how both work.

## Getting a mobile SIM

### The networks

Australia has **three main mobile networks: Telstra, Optus, and the TPG/Vodafone network**. Many cheaper providers (often called MVNOs) — such as Boost, Aldi Mobile and Amaysim — **run on these same networks** at lower prices, so you can get solid coverage without paying premium rates.

- **Telstra** generally has the **widest coverage in regional and remote areas**.
- In cities, all networks perform well, so price and data allowance usually matter more than coverage.

### Prepaid vs postpaid

- **Prepaid** is the easiest option for newcomers: you pay up front, there is **no contract and no credit check**, and you can switch any time.
- **Postpaid** (a monthly plan billed in arrears) can require **ID and sometimes an Australian credit history or bank account**, which is harder in your first weeks.

### What you need to buy a SIM

By law, SIM cards in Australia must be **registered to your identity**, so bring **photo ID (your passport)** when you buy and activate one. You can get SIMs at the **airport, supermarkets, convenience stores, post offices and telco shops**, and many phones support **eSIMs** you can activate online.

> Tip: a cheap **prepaid SIM** gives you a working number for job and rental applications immediately. Move to a better-value plan once your [bank account](/guides/open-an-australian-bank-account) is set up.

## Home internet (the NBN)

Most fixed home internet in Australia runs over the **National Broadband Network (NBN)** — national infrastructure you access by choosing a **retail internet provider** and a plan.

- Plans are sold in **speed tiers** — pick one based on how many people share it and what you do (streaming, video calls, gaming).
- **Connection can take a few days to a few weeks**, especially if a property has never been connected, so arrange it early after you move in.
- **Alternatives:** **home wireless / 5G internet** plans and **mobile hotspots** can get you online quickly without waiting for an NBN appointment.

## Saving money

- **Compare providers** — prices and data allowances vary a lot for the same coverage.
- Watch **international call and roaming** charges; use apps over wifi to call home.
- Many providers offer **introductory discounts** for the first few months.

## Next steps

With a number and internet sorted, you can apply for things online. See our guides on [opening a bank account](/guides/open-an-australian-bank-account), [finding work](/guides/how-to-find-work-in-australia), and [renting](/guides/renting-in-australia-tenant-rights).
`,
        faqs: [
            {
                q: 'Do I need ID to buy a SIM card in Australia?',
                a: 'Yes. SIM cards must be registered to your identity, so bring photo ID such as your passport when you buy and activate one.',
            },
            {
                q: 'Should I get prepaid or postpaid?',
                a: 'Prepaid is best for newcomers — no contract and no credit check. You can move to a postpaid plan later, once you have a bank account and credit history, if it is better value.',
            },
            {
                q: 'What is the NBN?',
                a: 'The National Broadband Network is Australia’s main fixed home-internet infrastructure. You choose a retail provider and a speed-tier plan to get connected.',
            },
        ],
    },
];

export function getGuide(slug: string): Guide | undefined {
    return GUIDES.find((g) => g.slug === slug);
}

/** Rough reading time in minutes from the Markdown body (~200 wpm). */
export function readingTime(body: string): number {
    const words = body.trim().split(/\s+/).length;
    return Math.max(1, Math.round(words / 200));
}
