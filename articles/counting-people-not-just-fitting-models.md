---
title: "Counting People, Not Just Fitting Models"
slug: "counting-people-not-just-fitting-models"
date: "2026-12-22"
updated: "2026-12-24"
description: "A sensor counted 4,812 visitors. It counted crossings. Here is how footfall data is made, why counts misbehave, and how to forecast them honestly."
tags: ["footfall", "pedestrian counts", "count regression", "time series", "forecasting", "evaluation"]
---

![Cover illustration: a dark street grid with pedestrians shown as teal dots, an amber counting line where one person crosses with a "+1", and a forecast line with an uncertainty band along the bottom.](counting-people-not-just-fitting-models/cover.png "Cover illustration: crossings become counts, and counts become a forecast with uncertainty.")

## Introduction: the number on the dashboard

At the end of a busy Saturday, the dashboard says 4,812 visitors came to the high street. A sensor above a doorway produced that figure. It counted crossings. The shopper who walked past, changed their mind and walked back added two. So did the courier who crossed the street twice without visiting a single shop.

Numbers like this shape real decisions. A council weighs whether to extend opening hours. A market manager decides whether to add stalls. An events team watches a live feed to manage crowding. Footfall has become one of the most widely used signals of how a place is doing. Retail researchers call it a common heuristic for town-centre vitality (Philp et al., 2022). Transport engineers use pedestrian volumes as the exposure term in safety models (Ryus et al., 2014). Event organisers use live counts to manage crowds.

It is tempting to treat footfall forecasting as a modelling problem. Choose an algorithm, feed it the counts, read off tomorrow. Anyone who has worked with pedestrian counts has probably met Negative Binomial regression. It is the standard remedy when Poisson regression underestimates how variable the counts are, and it is a good tool. But look closely at how footfall is collected, cleaned and tested, and the model is rarely the weakest link.

This article argues that **reliable footfall forecasting is a measurement-and-design problem before it is a modelling problem.** Four things decide which method is appropriate: what the sensor actually records, the statistical shape of the counts, the dependence between hours and places, and the decision the forecast must support. Honest validation against simple baselines then decides whether the result is any good.

![Seven connected cards labelled Define, Measure, Prepare, Explore, Model, Evaluate and Decide, with a dashed feedback arrow from Decide back to Measure.](counting-people-not-just-fitting-models/figure-01-pipeline.png "Figure 1. Footfall forecasting as a pipeline. Each stage constrains the next, and monitoring feeds back into recalibration.")

The article follows that pipeline (Figure 1). It starts with what footfall is and how it is counted. It moves to the statistical character of count data, then works through Poisson, Negative Binomial, time-series and machine-learning models. It ends with evaluation, a real case, a worked design and the limits of footfall as a measure.

## 1. What the count is, and what it is not

In UK place-management research, footfall is defined as “the number of people walking up and down a given town centre (or single street) regardless of their reasons for doing so” (Coca-Stefaniak, 2013, as quoted in Mumford et al., 2021). Transport engineering uses the term *pedestrian volume*: counts per period at a screenline, crossing or street segment (Ryus et al., 2014). Both describe a **pass-by count at a fixed point, aggregated over time**. Neither tells you how many different people came, how long they stayed or why they were there.

That distinction matters because related measures are routinely confused (Figure 2). Footfall counts crossings of a line. Divide by time and path width and you get a *flow rate*. *Density* is the number of people inside an area at one instant: a snapshot, not a movement. *Occupancy* is the number of people in a bounded space at one time. It is entries minus exits since opening, so small counting errors accumulate through the day. Counting *unique visitors* requires re-identifying individuals. One walker who passes, turns back and passes again adds two to footfall but one to unique visitors.

![Heads-up plan view of a pedestrian street with a counting line, a shaded zone, a shop doorway with in and out arrows, and one walker whose path crosses the line twice; four labelled cards define footfall, density, occupancy and unique visitors.](counting-people-not-just-fitting-models/figure-02-what-is-counted.png "Figure 2. Four measures that are often confused. Definitions follow Ryus et al. (2014) and Mumford et al. (2021).")

Footfall is analysed at several spatial scales: a doorway, a street segment, a zone, a whole centre or a district. It is also analysed across time, from one- to five-minute counts for crowd operations, to the hourly counts most open datasets publish, to daily and weekly totals for planning. The City of Melbourne, for example, has published hourly counts from its pedestrian sensor network since 2009. The right scale depends on the decision. Hourly counts suit staffing; weekly totals suit trend reporting.

### What drives footfall

Footfall responds to many interacting forces. Time of day and day of week are the most obvious, producing the rhythms in Figure 3. Seasons, school terms and public holidays layer on top. Then come weather and temperature, public-transport supply and disruption, events and attractions, opening hours and market days, street layout and land use, construction and closures, and the economic character of the catchment.

![Heatmap of mean pedestrians per hour by weekday and hour, darkest from late morning to early evening, strongest on Wednesday and Saturday market days.](counting-people-not-just-fitting-models/figure-03-footfall-signature.png "Figure 3. Footfall has a signature: a daily rhythm nested inside a weekly one, lifted here on market days. Illustrative synthetic data; the idea of footfall “signatures” comes from Mumford et al. (2021), who classified 155 UK centres by their temporal patterns.")

Those effects are often smaller, and more local, than intuition suggests. In one widely cited weather study, Aultman-Hall, Lane and Lambert (2009) analysed a year of hourly counts on a single downtown sidewalk in Montpelier, Vermont. They reported that precipitation reduced average hourly volume by about 13%. Weather and season together explained no more than about 30% of the variation in hourly volumes. That is one site in one town, and other studies report different magnitudes. The general lesson holds: weather matters, but it is not the main story.

It also helps to be precise about the role each variable plays:

- An **explanatory variable** is included to estimate its effect.
- A **predictor** is anything that improves prediction, whether causal or not.
- A **confounder** is associated with the factor of interest and also influences footfall. Leaving it out biases the estimated effect. A new store opening at the start of summer is the classic trap.
- Some variables, such as observed rainfall or actual event attendance, are legitimate for explaining the past but **are not known when a forecast is made**. That distinction returns in Section 6 as the problem of data leakage.

## 2. How a crossing becomes a number

Every footfall number comes from a measurement process with its own biases. Figure 4 summarises the main options.

![Five cards comparing manual counting, infrared counters, overhead thermal or 3D sensors, CCTV with computer vision, and Wi-Fi or Bluetooth sensing, each with a small drawing and notes on what it counts, its errors, privacy and best use.](counting-people-not-just-fitting-models/figure-04-measurement-methods.png "Figure 4. Five main ways to count pedestrians, each measuring something slightly different. Sources: Ryus et al. (2014); FHWA (2016); Ozan et al. (2021); Soundararaj, Cheshire and Longley (2020); ICO (2024, 2025).")

**Manual counting** is the reference standard. Observers with tally counters or apps record crossings of a line. Soundararaj, Cheshire and Longley (2020) used a purpose-built Android app to timestamp each pedestrian. Manual counting tires observers, costs money and covers only short periods. It remains the benchmark against which automated counters are validated. When a North Carolina team coded video manually to validate sensors, agreement between coders was very high: Lin’s concordance of 0.988 to 0.994 (Ozan et al., 2021). Short manual counts can then be scaled up to longer periods using *expansion factors* derived from permanent counters (Ryus et al., 2014).

**Infrared counters** are the workhorses of long-term monitoring. Active systems count breaks in a beam. Passive systems detect body heat crossing a field. Their characteristic failure is **occlusion**: two people walking side by side, or a tight group, can register as one (Figure 5). The undercount therefore grows with volume, which is exactly when accuracy matters most. In a North Carolina DOT field test on a shared path, one passive-infrared counter undercounted pedestrians by 31%. A second, which counted pedestrians and cyclists together, undercounted users by 44% (Ozan et al., 2021). The usual remedy is a site-specific correction factor: the manual count divided by the device count over the same period (FHWA, 2016). Accuracy figures deserve care. Secondary summaries of US pedestrian-counter validation studies report inconsistent numbers, which may reflect different error metrics. Cite the primary report rather than a summary.

![Three plan-view panels of a beam counter: a single walker counted correctly, two walkers side by side counted as one, and a group of three counted as one or two, with a note below giving field evidence of 31% and 44% undercounts in North Carolina (Ozan et al., 2021) and the correction-factor method (FHWA, 2016).](counting-people-not-just-fitting-models/figure-05-occlusion.png "Figure 5. Occlusion. Bodies crossing a beam at the same moment can register as a single break, and a close group may register as one or two people. Field evidence from Ozan et al. (2021); correction-factor method from FHWA (2016).")

**Overhead thermal and 3D sensors** count heads crossing a virtual line from above. They are less sensitive to lighting and usually store no identifiable image. Independent evaluations remain scarce, and performance is device-specific. In the same North Carolina test, one 3D unit at a very quiet site (about three pedestrians an hour) overcounted by a wide margin (Ozan et al., 2021). That reflects one demonstration unit in one place, not the whole technology.

**CCTV with computer vision** detects people, tracks them between frames and counts tracks that cross a line or enter a region. Here a key distinction matters. *Detections per frame* behave like density. *Crossings by tracked identities* behave like volume. Occlusion, darkness, rain, camera angle and tracking errors all distort counts, as when one person’s identity switches to another. A commercial video counter at a downtown Raleigh intersection had a volume-weighted overcount of about 6% for pedestrians (unweighted MPE 11%; MAPE 17%), with a correlation of 0.99 against manual counts. Its error metrics were higher at night (MAPE 29%) than by day (8%) (Ozan et al., 2021). Earlier studies reviewed by the FHWA (2016) found errors of roughly 5–13% for automated video counts. In the UK, any system that processes identifiable images of people is covered by the Information Commissioner’s Office (ICO) video-surveillance guidance (ICO, 2024). Processing on the device so that only counts leave the camera can reduce the compliance burden. It does not remove it.

**Wi-Fi and Bluetooth sensing** listens for the “probe requests” phones broadcast while searching for networks. It is cheap and covers wide areas, but devices are not people. Some people carry no phone. Some carry two. Phone shops, bus stops and seated customers add background noise. Modern phones also randomise their hardware addresses to protect privacy. Fenske et al. (2021) tested 264 devices spanning 160 models and found that randomisation behaviour varies by manufacturer and operating-system version.

A detailed UK validation study shows how much processing these counts need before they approximate people (Soundararaj, Cheshire and Longley, 2020). Section 7 follows one of its sessions from raw probe requests to a calibrated count. One caveat matters here. The authors report signed errors under the label MAPE, and their validation covered twelve half-hour sessions. The figures are indicative rather than definitive.

![Two bar charts. Left: error falls from about 425% for raw probe requests to 30% after a signal-strength filter and minus 18% after sequence-number clustering. Right: final calibrated error of 9%, 55%, 10%, 33% and 11% at five London sites.](counting-people-not-just-fitting-models/figure-06-wifi-error.png "Figure 6. Wi-Fi counts approximate people only after filtering and site calibration. Data from Soundararaj, Cheshire and Longley (2020); values as reported by the authors.")

Privacy is not an afterthought here. The ICO’s UK GDPR guidance uses a Wi-Fi analytics example: if an individual can be identified from a MAC address, or from other information the operator holds, the data are personal data (ICO, 2025). Hashing reduces the risk. It is not the same as anonymisation.

Other sources fill specific gaps. Mobile-network aggregates give wide coverage, but they measure coarse presence rather than pass-by counts, and they are biased by operator market share. Ticketing and smart-card data record entries precisely, but only for people who use the service. Surveys capture purpose and demographics, but only from small samples. Open sensor networks such as Melbourne’s provide long hourly benchmarks, with their own outages and sensor replacements.

The practical lesson is simple. **Every counting method measures a proxy for people.** Record which sensor produced each count. Calibrate it against manual counts. Never treat counts from different technologies as interchangeable.

## 3. Why a column of counts misbehaves

Go back to the dashboard number. Before any model sees it, the shape of the column has already ruled some methods in and some out.

Footfall counts are non-negative integers. Their distribution is bounded at zero and typically right-skewed when the mean is low. Their variance grows with the mean. That alone separates counts from continuous measurements such as temperature or height, and it is why ordinary least squares is an awkward default.

It also helps to keep four things apart:

1. The **marginal distribution**: all the counts pooled together.
2. The **conditional distribution**: counts given particular predictors, such as Saturdays at noon with light rain. This is what a model specifies.
3. The **expected count**, μ(x): the mean of that conditional distribution.
4. A **forecast**: a predictive distribution for a future period, which carries extra uncertainty about parameters and about the future itself.

### Overdispersion is relative to a model, not a property of a column

A Poisson model assumes that the conditional variance equals the conditional mean. When the variance is larger, the data are *overdispersed*. A Poisson model’s standard errors and intervals then become too narrow (Ver Hoef and Boveng, 2007). The common mistake is to diagnose overdispersion from the raw column of counts. Pool a 3 a.m. hour averaging five people with a Saturday lunchtime averaging two thousand. The marginal variance will be enormous even if every individual hour were perfectly Poisson.

Figure 7 makes the point with synthetic data. Pooled across every hour, the variance is about 222 times the mean. Once the counts are conditioned on weekday and hour, a Poisson model’s Pearson dispersion is about 9.9. That is still clearly overdispersed, but on a far smaller scale.

![Left: skewed histogram of pooled hourly counts with a variance-to-mean ratio of about 222. Right: log-log scatter of cell variance against cell mean, with a Poisson line and a curved Negative Binomial line fitting the points, and a Pearson dispersion of about 9.9.](counting-people-not-just-fitting-models/figure-07-dispersion.png "Figure 7. Pooled counts exaggerate overdispersion; judge it after conditioning on predictors. Illustrative synthetic data drawn from a Negative Binomial distribution (α = 0.04).")

Overdispersion should therefore be assessed relative to a fitted model. Useful checks include:

- The Pearson dispersion statistic: the sum of squared Pearson residuals divided by the residual degrees of freedom. Values well above 1 signal a problem.
- A likelihood-ratio test of a Negative Binomial model against Poisson.
- A plot of squared residuals against fitted means (Ver Hoef and Boveng, 2007).
- Calibration tools for count forecasts, such as the non-randomised probability integral transform (Czado, Gneiting and Held, 2009).

In footfall, overdispersion usually comes from unobserved heterogeneity, such as events, promotions or a busker. Groups arriving together, missing covariates, aggregation over uneven sub-periods, serial correlation and multiplicative measurement error do the same.

### Not every zero means nobody came

Zeros deserve their own attention because they arise for different reasons (Figure 8).

- **Sampling zeros** happen when a place is open but quiet. They are genuine observations, and a count model expects them at low means.
- **Structural zeros** happen when a market is closed or a gate is locked. They are zero by design.
- **False zeros** happen when the sensor is offline and the logger writes 0 anyway. Sensor faults can show up as runs of repeated zeros in logged data.

The three need different treatment. Keep the first. Model or exclude the second. Record the third as missing.

![Bar chart of hourly counts over three days at a market hall, with shaded closed hours, amber dots marking a quiet opening hour on each of the three days, and a run of false zeros during a sensor outage shown with dashed bars for the unknown true values.](counting-people-not-just-fitting-models/figure-08-zeros.png "Figure 8. Three causes of zero need three treatments. Illustrative synthetic data.")

### Dependence everywhere

Standard regression assumes observations are independent given the predictors. Footfall is not. It has daily and weekly cycles and short-run autocorrelation: a busy 2 p.m. hour makes the following hour more likely to be busy. It has trends and abrupt regime changes, from COVID-19 to hybrid working to a new station. Neighbouring streets share pedestrians, and sites differ enormously. Across the Melbourne sensors used in one recent benchmark, mean hourly counts ranged from 147 to 1,508 (Hari et al., 2026).

Before choosing a model, look at:

- hour-by-weekday profiles for each site;
- a mean–variance plot by cell;
- the dispersion of a Poisson model with calendar terms;
- observed versus expected zeros;
- residual autocorrelation at lags of 1, 24 and 168 hours;
- differences between sites;
- structural breaks;
- the history of sensor calibration.

## 4. From Poisson to Negative Binomial, and beyond

With the shape of the data in view, model choice becomes a series of small, testable steps rather than a leap to the most complicated method.

### Why not linear regression?

Ordinary linear regression is not always wrong for footfall. For high-volume daily totals, or for log-transformed counts, it can be adequate and easy to interpret. But it can predict negative footfall. It assumes constant variance when count variance grows with the mean. And back-transforming log-scale predictions introduces bias. Linear models are used on pedestrian counts, but they sit awkwardly with non-negative, right-skewed data. Negative Binomial count models handle both features directly. One technical trap: AIC values for a model of *y* and a model of log *y* cannot be compared directly.

### Poisson regression

The Poisson model gives the probability of observing *y* people in an interval as

$$P(Y = y) = \frac{e^{-\mu}\mu^{y}}{y!}, \qquad y = 0, 1, 2, \ldots$$

and links the expected count to predictors through a logarithm:

$$\log \mu_i = \log t_i + \mathbf{x}_i^{\top}\boldsymbol{\beta}.$$

Exponentiating a coefficient gives an **incidence-rate ratio (IRR)**, the multiplicative change in expected footfall for a one-unit change in a predictor. The term log *t*ᵢ is an **offset**: a predictor whose coefficient is fixed at 1. Here *t*ᵢ is the exposure, such as the number of minutes the sensor was actually working. The coefficients then describe rates per minute rather than raw counts.

Offsets matter more than they first appear (Figure 9). A sensor that was up for only 45 minutes and recorded 300 people saw a higher rate than one that recorded 360 over a full hour. The raw counts rank them the other way round. Outages, late openings and daylight-saving changes all create intervals of different lengths. In statsmodels, passing `exposure=minutes` adds `log(exposure)` to the linear predictor with its coefficient fixed at 1. The discrete `NegativeBinomial` documentation says that an offset “is added to the linear prediction with coefficient equal to 1”, and that `log(exposure)` is added in the same way (statsmodels developers, n.d.).

![Two bar charts: raw counts of 300 and 360 suggest hour B is busier, but rates of 6.67 and 6.00 people per minute show hour A is busier. A side panel shows the model equation with a log-minutes offset.](counting-people-not-just-fitting-models/figure-09-exposure-offset.png "Figure 9. Counts need exposure. Illustrative numbers.")

The Poisson model’s strength is its simplicity. If the mean is specified correctly, its coefficient estimates stay consistent even under overdispersion. Its weakness is the assumption that variance equals mean. When that fails, its standard errors are too small and its intervals overconfident. The remedies are robust standard errors, quasi-Poisson or a Negative Binomial model.

### Negative Binomial regression

The Negative Binomial model is easiest to understand as a Poisson model with hidden variation. Suppose each hour has its own unobserved “busyness multiplier” ν. It is drawn from a gamma distribution with mean 1 and variance α. Conditional on that multiplier, counts are Poisson with mean μν. Averaging over the multiplier gives a Negative Binomial distribution with mean μ and variance

$$\operatorname{Var}(Y) = \mu + \alpha\mu^{2}.$$

This is the **NB2** parameterisation, the most common one. Its probability mass function is

$$P(Y = y) = \frac{\Gamma(y + 1/\alpha)}{\Gamma(y+1)\,\Gamma(1/\alpha)} \left(\frac{1}{1+\alpha\mu}\right)^{1/\alpha} \left(\frac{\alpha\mu}{1+\alpha\mu}\right)^{y}.$$

As α approaches zero, the extra variation disappears and the model collapses back to the Poisson. Figure 10 shows the effect at a fixed mean: a wider spread and a longer right tail.

![Three probability curves with mean 20: a tall narrow Poisson, and two progressively flatter and wider Negative Binomial curves with variances of 40 and 120.](counting-people-not-just-fitting-models/figure-10-poisson-vs-nb.png "Figure 10. Same mean, wider spread. Exact distributions with illustrative parameters.")

Parameterisations are a common source of confusion, so it is worth being explicit:

| Name | Variance | Where you will meet it |
|---|---|---|
| NB2 | μ + αμ² | statsmodels `NegativeBinomial`, where `loglike_method="nb2"` is the default; R’s `MASS::glm.nb`, with θ = 1/α and a larger θ meaning closer to Poisson |
| NB1 | μ + αμ | statsmodels `NegativeBinomial(loglike_method="nb1")` |

There is also a software trap. In statsmodels, the **generalised linear model (GLM)** Negative Binomial family treats α as a fixed number (1 by default) unless you supply it. The discrete-model `NegativeBinomial` class estimates α from the data. Fitting the first while believing you have fitted the second is an easy mistake.

Interpretation works as in the Poisson case. Take some invented values. Suppose the rainfall coefficient is −0.15 per millimetre per hour. The IRR is e^(−0.15) ≈ 0.861. Each extra millimetre is associated with about 13.9% lower expected footfall, holding the other terms fixed. Now suppose the expected count is 400 and α = 0.05. The NB2 variance is 400 + 0.05 × 400² = 8,400, a standard deviation of about 92. A Poisson model would give a standard deviation of 20. Its intervals would be roughly four and a half times too narrow.

**Is the extra parameter worth it?** A likelihood-ratio test of Negative Binomial against Poisson is the usual starting point, with a subtlety. Because α = 0 sits on the boundary of the allowed values, the test statistic’s null distribution is a 50:50 mixture of χ²₀ and χ²₁. The naive p-value should be halved. Beyond the test, compare information criteria. Check that the Negative Binomial model’s own Pearson dispersion is close to 1. Look at rootograms. Most importantly, compare out-of-sample forecasts.

**Negative Binomial or quasi-Poisson?** Both add a single parameter, but they make different bets about how noise grows with footfall (Figure 11). Quasi-Poisson assumes variance proportional to the mean (φμ, where φ is a dispersion parameter). NB2 adds a quadratic term (μ + αμ²). Because fitted models weight each observation by the inverse of its variance, NB2 gives busy hours and busy sites relatively *less* influence than quasi-Poisson. Ver Hoef and Boveng (2007) recommend plotting squared residuals against fitted means and seeing which shape fits.

![Line chart of variance against expected count: Poisson as a shallow line, quasi-Poisson as a steeper line, and the Negative Binomial as a curve that overtakes quasi-Poisson at an expected count of 150.](counting-people-not-just-fitting-models/figure-11-mean-variance.png "Figure 11. Each count model bets differently on how noise grows with footfall. Illustrative parameters; the weighting argument follows Ver Hoef and Boveng (2007).")

### What Negative Binomial regression does not fix

This is the point most often lost. The Negative Binomial model absorbs extra variance. It does **not** fix:

- serial correlation between hours;
- spatial dependence between neighbouring streets;
- structural zeros;
- persistent differences between sites;
- variables missing from the model;
- biased sensors;
- behaviour that shifts after a new station opens.

Each needs a different tool. A Negative Binomial model is a strong default for modelling differences in expected footfall across places and conditions. Much of the applied literature on pedestrian counts builds on it. On its own, it is not a forecasting strategy.

### Zero-inflated and hurdle models

When zeros have a distinct cause, two families of models handle them explicitly (Figure 12). A **zero-inflated** model mixes a process that always produces zero (the gates are locked) with an ordinary count process that can also produce zero. A **hurdle** model first asks a yes-or-no question: did anyone come at all? It then models positive counts with a zero-truncated distribution (Zeileis, Kleiber and Jackman, 2008).

![Two flow diagrams. Zero-inflated: each hour leads either to a structural process that always gives zero or to a count process that can give zero, one, two and so on. Hurdle: a binary gate gives zero for no, or leads to a zero-truncated count of one, two, three and so on.](counting-people-not-just-fitting-models/figure-12-zi-vs-hurdle.png "Figure 12. Two different stories about where zeros come from. After Zeileis, Kleiber and Jackman (2008).")

Both are useful for part-time sites or spaces that close at night. Neither should be chosen simply because a dataset contains zeros. A Negative Binomial model already predicts plenty of zeros at low means, so compare observed with expected zeros first. Often the cleanest solution is to exclude closed periods by design or to add opening status as a predictor. Neither model should be used to soak up the false zeros of a sensor outage.

### Smooth effects with GAMs

Generalised additive models replace straight-line effects with smooth curves while keeping a Poisson or Negative Binomial response:

$$\log\mu = \beta_0 + f_1(\text{hour}) + f_2(\text{temperature}) + f_3(\text{day of year}) + \cdots$$

They suit the non-linear relationships footfall is full of. Both very cold and very hot weather can suppress walking. Daily and annual cycles are naturally periodic. Partial-effect plots keep the model interpretable. The risks are overfitting and wiggly curves that do not transfer from one site to another.

## 5. Time, memory and machine learning

A model that treats each hour as an independent stranger misses one of footfall’s most useful signals: what happened an hour ago.

### Representing time properly

A regression with hour and weekday terms models **deterministic seasonality**. Every Saturday at noon gets the same expected boost. It still assumes that, once those terms are included, one hour’s surprise says nothing about the next. Time-series models drop that assumption and represent **serial dependence** directly. An unusually busy morning raises the forecast for the afternoon.

Every footfall forecast should face the **seasonal naive** benchmark: predict that this hour will look like the same hour last week.

$$\hat{y}_{t+h} = y_{t+h-s}, \qquad s = 168 \text{ for hourly data with a weekly cycle}$$

Within the first week after the forecast origin (h = 1, …, 168), this repeats the last observed week. For longer horizons, keep repeating that same observed week rather than reading counts from the target period.

It sounds trivial, but it is surprisingly hard to beat (Hyndman and Athanasopoulos, 2021). Beyond it sit exponential smoothing, seasonal ARIMA and dynamic regression, which is regression with ARIMA errors. Trasberg, Soundararaj and Cheshire (2021), for instance, compared seasonal ARIMA and dynamic regression when linking footfall to retail turnover. Count-specific time-series models, such as INGARCH models with Poisson or Negative Binomial errors implemented in R’s `tscount` package (Liboschik, Fokianos and Fried, 2017), keep the count nature of the data while modelling dependence. When data cover several sites, mixed models with site-level random effects account for repeated measurements. Spatial or graph-based models capture dependence between neighbouring streets that share pedestrians.

### Where machine learning fits

Machine learning is best seen as a complementary family, not an automatic upgrade.

- Tree ensembles such as random forests capture non-linearities and interactions, but extrapolate poorly beyond the range of the training data.
- Gradient boosting (XGBoost, LightGBM, CatBoost) can work very well with calendar and lag features. It supports Poisson or Tweedie objectives that respect the count nature of the target.
- Recurrent networks learn sequence dynamics but typically need long histories.
- Time-series foundation models offer “zero-shot” forecasting for new series, without site-specific training.

How the target is treated matters as much as the algorithm. Squared-error loss on raw counts treats footfall as a generic number. Busy hours dominate it, and models that extrapolate can predict negative counts. Training on log(1 + *y*) and naively back-transforming tends to produce forecasts biased low. A Poisson objective models the log of the expected count directly. None of these objectives produces a predictive distribution by default, so intervals must be added through quantile loss, conformal prediction or distributional boosting.

The evidence is encouraging but specific. Taecharungroj and Ntounis (2025) trained a random forest on OpenStreetMap amenity features for 960 UK footfall counters. It explained about 67% of the variation in a held-out test set, with hotels, pedestrian ways and retail among the most important features. But this predicts the level of footfall across places, not hour-by-hour forecasts. Feature importance is not causation.

On the forecasting side, a 2026 benchmark by Hari et al. compared seasonal naive, LightGBM, CatBoost, two deep-learning models (N-HiTS and PatchTST) and two foundation models (TimesFM and Chronos-2). It used data from the SAIL2025 maritime festival in Amsterdam and from Melbourne’s sensor network. With limited history, seasonal naive “remains a strong baseline for long-horizon forecasting on high-volume sensors”. Boosted trees were competitive on lower-volume sensors, but more sensitive to event-driven shifts at high-volume sites. Foundation models excelled in the data-rich, strongly seasonal regime when given a long context. The study is a preprint. It used no weather or calendar covariates and reported point forecasts only, so its conclusions are a guide, not a verdict.

Machine learning is most likely to add value when there are many sites and many interacting predictors, when histories are long and operational horizons short, and when accuracy matters more than interpretable effects. A simpler statistical model is preferable when data are short, when stakeholders need IRRs they can reason about, when calibrated uncertainty matters, or when the seasonal naive is already hard to beat. Hybrids can combine strengths: for example, boosting on the residuals of a Negative Binomial model, or Poisson-objective boosting with conformal intervals. Figure 13 pulls the model choices together.

![Vertical flowchart starting from cleaned counts and a Poisson model, asking five yes-or-no questions about overdispersion, separate-cause zeros, residual autocorrelation, multiple sites and data-rich accuracy goals, each leading to an action, and ending with rolling-origin testing against a seasonal-naive baseline.](counting-people-not-just-fitting-models/figure-13-model-choice.png "Figure 13. Start simple, and let diagnostics add complexity. Every candidate faces the same honest evaluation.")

## 6. How to prepare and test a forecast

A model can pass every statistical test and still fail on Monday morning. Often the reason lies in how the data was prepared or tested, not in the maths.

### Preparation: most errors happen before the model

Most footfall modelling errors are made before any model is fitted. A sound workflow:

- **Define the unit:** sensor × direction × interval, recording whether the device counts crossings or detections.
- **Fix the interval:** aggregate only from complete finer intervals.
- **Timestamps:** store Coordinated Universal Time (UTC) alongside local time, because daylight saving creates 23- and 25-hour days.
- **Exposure:** record the minutes each sensor was actually observing.
- **Outages:** separate them from true zeros using uptime logs. Never fill missing values with zero.
- **Anomalies:** check spikes against event calendars before deciding whether they are errors or real events.
- **Calibration:** apply calibration factors and record their uncertainty.
- **Lags:** for direct h-step forecasts, only use lags at least as long as the horizon. A week-ahead hourly forecast cannot use yesterday’s count.

That last point generalises into the most important rule in forecasting: **use only what you would know at the forecast origin** (Figure 14). Calendars, opening hours, planned events, weather *forecasts* and counts up to the origin are fair game. Observed weather, actual event attendance, unplanned disruptions and counts inside the target period are not. Using them makes backtests look better than real forecasts can achieve.

![Timeline with a vertical line marking the forecast origin. Safe features known at the origin are listed above the past side; features only known later, which leak if used, are listed below the future side.](counting-people-not-just-fitting-models/figure-14-leakage.png "Figure 14. Information available at the forecast origin versus information that leaks into ex-ante forecasts.")

### Validation: test the way you will forecast

Random train–test splits are the commonest way to flatter a footfall model. When observations depend on their neighbours in time and space, a random split lets the model learn from hours on either side of each test hour. Roberts et al. (2017) recommend block cross-validation “wherever dependence structures exist in a dataset, even if no correlation structure is visible in the fitted model residuals”.

For forecasting, that means **rolling-origin** (walk-forward) evaluation. Train on everything up to a point. Forecast the next window at the operational horizon. Move the origin forward and repeat. If the model will be used at new locations, hold out entire sites. Tune hyperparameters only within training windows, and touch the test period once (Figure 15).

![Four validation schemes shown as rows of coloured blocks along a time axis: a random split with scattered test weeks, a chronological holdout with a test block at the end, rolling-origin rows with growing training windows each followed by a test window, and leave-site-out with one site held out entirely.](counting-people-not-just-fitting-models/figure-15-validation.png "Figure 15. Validate the way you will forecast. Following Roberts et al. (2017) and Hyndman and Athanasopoulos (2021).")

### Metrics: choose them deliberately

No single metric tells the whole story. The common ones behave very differently on footfall data:

| Metric | What it tells you | Watch out for |
|---|---|---|
| MAE | Typical error in people per interval | Busy sites dominate when pooled across sites |
| RMSE | Penalises large misses | Very sensitive to event spikes |
| MAPE | An intuitive percentage | Undefined at zero, explodes at low counts |
| WAPE | Pooled percentage error | Weighted towards busy periods |
| MASE | MAE divided by the in-sample seasonal-naive MAE (Hyndman and Koehler, 2006) | Below 1 means smaller MAE than that scaling factor, not automatically a test-set win; broadly comparable across sites with similar seasonal patterns |
| Poisson or NB deviance | Fit on the count scale (in-sample, or out-of-sample predictive deviance) | Depends on the assumed distribution |
| AIC and BIC | In-sample comparison on the same data | Say nothing directly about forecast accuracy |
| Interval coverage, PIT | Whether the uncertainty is honest (Czado, Gneiting and Held, 2009); use the non-randomised PIT for counts | Needs probabilistic forecasts |

Errors should be reported by site, weekday, hour, count range and event versus non-event periods, not just as a single average.

### Communicating uncertainty

A forecast is a range, not a line (Figure 16). Report prediction intervals. Check on held-out data that a 90% interval really contains about nine in every ten outcomes. Show the seasonal-naive forecast alongside, so decision-makers can see what the model adds. Explain which factors widen the interval, such as events, low counts or short history. Flag sensor bias separately from statistical uncertainty. A well-calibrated interval around a biased count is still wrong.

![Line chart of hourly footfall: three days of grey history, then a weekend forecast with a teal mean line inside shaded 50% and 90% bands, a dashed amber seasonal-naive line, and black dots for actual held-out values.](counting-people-not-just-fitting-models/figure-16-forecast-intervals.png "Figure 16. A forecast with 50% and 90% prediction intervals against a seasonal-naive benchmark. Illustrative synthetic data; intervals are Negative Binomial quantiles.")

### The decision the forecast must support

The fourth deciding factor lives in the meeting, not the notebook. Roster planning for a market street needs a one-week-ahead hourly count. It also needs a loss that punishes a short-staffed hour more than an overstaffed one, and intervals narrow enough to set a threshold. A quarterly report to a board, or a bid for market funding, needs a monthly or seasonal total, a roughly symmetric loss and an honest range around the change. Those briefs rarely want the same model. The first leans on recent lags, weather forecasts and rolling weekly backtests. The second leans on seasonal terms and a grain coarse enough to survive a sensor outage.

Write the decision down before fitting anything: the horizon, the action the number triggers, and the cost of being wrong in each direction. If a forecast does not change a decision, its accuracy is a hobby.

## 7. One pavement on Oxford Street, and a template for your own site

### A real case: one pavement on Oxford Street

The argument now becomes concrete. The clearest published demonstration that counting is design work comes from a Wi-Fi pilot on Oxford Street, London, on 20 December 2017 (Soundararaj, Cheshire and Longley, 2020). Over half an hour from 12:30, a sensor recorded about 60,000 probe requests. A researcher on the pavement tallied 3,722 people with a counting app. Both measurements describe the same pavement and the same thirty minutes.

The authors grouped probe requests by MAC address for every minute of the window. They compared that minute-by-minute series with the manual one, and the mean absolute percentage error was about 425%. The gap is not the ratio of the two totals above. It comes from devices seen many times, devices nearby but not on the pavement, and walkers who pass more than once.

The authors then changed one design choice at a time (Figure 6). First they discarded probe requests below a signal-strength threshold of −71 dBm. That broadly separates devices carried past the sensor from those inside shops and nearby premises. The error fell to 30%. Next they grouped probe requests sharing sequence numbers, a fingerprint that survives MAC-address randomisation. The error moved to −18%, now a slight undercount. Only after both steps did the series behave enough like a count of people to be calibrated.

Calibration was necessary because phone ownership and sensor placement differ by site. Across five Central London locations, the authors collected manual counts in twelve half-hour sessions and computed an adjustment factor for each. Final errors were 9%, 55%, 10%, 33% and 11%. The worst site was not the busiest. It was a restaurant with seating on both sides of the sensor, where diners’ phones lingered within range. Its adjustment factor was 0.51. A kiosk overlooking a station entrance needed 1.60.

Three lessons carry into forecasting. First, the raw series is not the quantity anyone wants to forecast. Turning devices into people took a sequence of documented, site-specific transformations, and each step moved the answer further than most model choices will. Second, the errors are signed but labelled MAPE, and twelve half-hour sessions is a thin validation. The numbers indicate magnitude, not precision. Third, the decision that mattered most was not a model. It was what the sensor measured, and what the operator did with the signal before a number reached a spreadsheet.

The decision this case supported was whether the Wi-Fi series could stand in for a footfall count at all, and what correction to apply if so. A town-centre team faces the same question before it can ask a model for a forecast: is this series a count of people, of devices or of crossings, and under which conditions? Sections 4 to 6 assume that question has been answered. This case shows how much work the answer takes.

### A template for your own site

The rest of this section turns the same sequence into a design template. Imagine a town-centre market street with four counting locations. Two sit beside stalls that trade on Wednesdays and Saturdays. The goal is to forecast hourly footfall a week ahead for staffing, and to estimate the market-day effect. This is a design sketch with simulated data, not an empirical study.

The unit of observation is location × hour, with a schema along these lines:

| Field | Meaning | Type |
|---|---|---|
| `timestamp` | Start of interval (local time; UTC stored) | Datetime |
| `location_id` | Counting location | Categorical |
| `pedestrian_count` | Calibrated count in the interval | Non-negative integer |
| `observation_minutes` | Minutes the sensor was working | Numeric |
| `market_day` | Market trading | Binary |
| `rainfall_fcst`, `temperature_fcst` | Weather *forecasts* issued before the origin | Numeric |
| `event_indicator` | Planned event | Binary |

The models below use `hour` and `dow`, derived from `timestamp`. `temperature_fcst` and `event_indicator` are held back for the richer candidates.

The candidates are:

1. A seasonal-naive baseline using a lag of 168 hours.
2. A Poisson GLM with an exposure offset.
3. An NB2 model with the same terms.
4. LightGBM with a Poisson objective on calendar, lag-168 and forecast-weather features.

Each is evaluated with weekly rolling origins at a seven-day horizon. The metrics are MAE, MASE, 90% prediction-interval coverage and out-of-sample predictive deviance. Add a leave-one-location-out check if new sites are planned. Intervals come from Poisson or NB2 predictive quantiles for the GLMs and from empirical residual quantiles for seasonal naive and LightGBM. The core of the statistical side looks like this in Python:

```python
# SYNTHETIC DATA ONLY: demonstrates the workflow; produces no empirical findings.
# Assumes df is the simulated hourly grid described above.
import numpy as np
import pandas as pd
import statsmodels.api as sm
import statsmodels.formula.api as smf

df = df.sort_values(["location_id", "timestamp"]).reset_index(drop=True)
df["hour"] = df["timestamp"].dt.hour
df["dow"] = df["timestamp"].dt.dayofweek
cutoff = df["timestamp"].max() - pd.Timedelta(weeks=8)
train = df[df["timestamp"] <= cutoff]

f = "pedestrian_count ~ C(location_id) + C(dow) + C(hour) + market_day + rainfall_fcst"

# Poisson GLM with an exposure offset (log(minutes), coefficient fixed at 1)
pois = smf.glm(f, train, family=sm.families.Poisson(),
               exposure=train.observation_minutes).fit()
pearson_dispersion = (pois.resid_pearson**2).sum() / pois.df_resid

# NB2 with alpha estimated by maximum likelihood (not the GLM default of alpha = 1)
nb = smf.negativebinomial(f, train, exposure=train.observation_minutes,
                          loglike_method="nb2").fit(maxiter=200, disp=False)
irr_market = np.exp(nb.params["market_day"])

# Seasonal-naive baseline for a one-week horizon: same hour, same location, one week earlier
# Assumes df has complete hourly rows, sorted by location and timestamp; for longer horizons repeat the last observed week
df["snaive"] = df.groupby("location_id").pedestrian_count.shift(168)
```

The result would be reported as something like: “On market days, expected footfall is *X* times the level on other days (95% CI …), holding hour, weekday, location and forecast weather fixed.” Alongside it would go per-site MASE against the seasonal naive and the observed coverage of the 90% intervals. The limitations of the toy setup should be stated too: simulated hours that are independent of each other, a single dispersion parameter for every site, no sensor bias, and a known true model.

## 8. What the counts cannot tell us

Even a perfectly evaluated model inherits the limits of its data.

- **Systematic bias:** sensors undercount groups, video struggles at night, and Wi-Fi counts devices rather than people.
- **Representativeness:** Soundararaj, Cheshire and Longley (2020) note that mobile ownership varies widely by geography and demographic group. Children, wheelchair users and groups may be counted differently, and few studies have quantified it.
- **Placement:** sensors sit where businesses or councils chose to put them, usually on busy commercial streets. Scaling their counts up to a whole city means extrapolating to places that may be very different.
- **Correlated outages:** if sensors fail in storms, weather effects are biased.
- **Drift:** new stations, redevelopment and changing work patterns cause the past to stop resembling the future. Residuals need monitoring and models need refitting.

Most importantly, **footfall is not the same as value.** It measures activity, not spending, wellbeing, accessibility or inclusion. Trasberg, Soundararaj and Cheshire (2021) found footfall strongly related to retail turnover in their sample. But the relationship varies by retailer and site. A crowded corridor can be a hostile through-route rather than a successful place. Read footfall alongside dwell time, the diversity of users, vacancy rates and qualitative evidence.

Several research directions are active:

- privacy-preserving analytics and on-device processing;
- sensor fusion, combining manual, infrared, video and device counts;
- counting reliably in crowded scenes;
- transferring models to sites with no history;
- forecasts that report calibrated uncertainty as standard;
- spatiotemporal models of whole sensor networks.

One of the clearest gaps is fairness and representativeness: who is, and who is not, being counted.

## Conclusion: the number is a chain of decisions

Return to the number on the dashboard. Whether it can be trusted, and whether a forecast of it is useful, depends less on the algorithm than on a chain of earlier decisions:

- **The sensor** decides what is counted, and with what bias.
- **The data’s shape** decides which models are plausible: counts that are conditionally overdispersed, zeros with different causes, and strong dependence across space and time.
- **The decision** fixes the horizon, the acceptable error and the kind of uncertainty that matters.
- **Validation**, done the way the forecast will actually be used and against a seasonal-naive baseline, decides whether any of it works.

Negative Binomial regression sits at the hinge of this chain. It is a natural next step once a Poisson model’s dispersion shows that counts vary more than it allows. It remains one of the most interpretable tools for quantifying how much busier some places and hours are than others. But it deals only with overdispersion. Dependence between hours, structural zeros, site differences, biased sensors and a changing city all need their own answers.

What remains hard is measuring crowds accurately, forecasting through events nobody scheduled, and knowing who the counts leave out. The most useful habit is also the simplest. Before trusting any footfall forecast, ask what the sensor really counted, and whether the model beat last week.

---

## A note on the figures

Figures 3, 7, 8 and 16 use synthetic data generated to illustrate concepts and are labelled as such. Figure 6 reports published results from Soundararaj, Cheshire and Longley (2020); the evidence strip in Figure 5 reports published figures from Ozan et al. (2021) and the correction-factor method from FHWA (2016). All other figures are conceptual diagrams, sourced comparisons, or use illustrative numbers or parameter values.

## References

Aultman-Hall, L., Lane, D. and Lambert, R.R. (2009) ‘Assessing impact of weather and season on pedestrian traffic volumes’, *Transportation Research Record: Journal of the Transportation Research Board*, 2140(1), pp. 35–43. doi:[10.3141/2140-04](https://doi.org/10.3141/2140-04).

Coca-Stefaniak, J.A. (2013) *Successful town centres: Developing effective strategies*. Technical report. London: Association of Town and City Management (ATCM)/GFirst. Available at: [University of Greenwich repository](https://gala.gre.ac.uk/id/eprint/14927/).

Czado, C., Gneiting, T. and Held, L. (2009) ‘Predictive model assessment for count data’, *Biometrics*, 65(4), pp. 1254–1261. doi:[10.1111/j.1541-0420.2009.01191.x](https://doi.org/10.1111/j.1541-0420.2009.01191.x).

Federal Highway Administration (FHWA) (2016) *Exploring Pedestrian Counting Procedures: A Review and Compilation of Existing Procedures, Good Practices, and Recommendations*. Report FHWA-HPL-16-026. Washington, DC: US Department of Transportation.

Fenske, E., Brown, D., Martin, J., Mayberry, T., Ryan, P. and Rye, E. (2021) ‘Three years later: A study of MAC address randomization in mobile devices and when it succeeds’, *Proceedings on Privacy Enhancing Technologies*, 2021(3), pp. 164–181. doi:[10.2478/popets-2021-0042](https://doi.org/10.2478/popets-2021-0042).

Hari, T., Li, Z., Xin, Y., Daamen, W. and Hoogendoorn, S. (2026) ‘How good are time-series foundation models for pedestrian crowd count forecasting? A cross-dataset comparative study’, arXiv:2609.16415 [cs.LG]. Preprint, submitted to IEEE ITSC 2026; not peer-reviewed. doi:[10.48550/arXiv.2609.16415](https://doi.org/10.48550/arXiv.2609.16415). Available at: [arxiv.org/abs/2609.16415](https://arxiv.org/abs/2609.16415).

Hyndman, R.J. and Athanasopoulos, G. (2021) *Forecasting: Principles and Practice*. 3rd edn. Melbourne: OTexts. Available at: [OTexts](https://otexts.com/fpp3).

Hyndman, R.J. and Koehler, A.B. (2006) ‘Another look at measures of forecast accuracy’, *International Journal of Forecasting*, 22(4), pp. 679–688. doi:[10.1016/j.ijforecast.2006.03.001](https://doi.org/10.1016/j.ijforecast.2006.03.001).

Information Commissioner’s Office (ICO) (2024) *Video surveillance (including guidance for organisations using CCTV)*. Available at: [ICO video surveillance guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/cctv-and-video-surveillance/guidance-on-video-surveillance-including-cctv/).

Information Commissioner’s Office (ICO) (2025) *Can we identify an individual indirectly from the information we have (together with other available information)?* ICO guidance: What is personal data? Available at: [ICO guidance on identifying individuals indirectly](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/personal-information-what-is-it/what-is-personal-data/can-we-identify-an-individual-indirectly).

Liboschik, T., Fokianos, K. and Fried, R. (2017) ‘tscount: An R package for analysis of count time series following generalized linear models’, *Journal of Statistical Software*, 82(5), pp. 1–51. doi:[10.18637/jss.v082.i05](https://doi.org/10.18637/jss.v082.i05).

Mumford, C., Parker, C., Ntounis, N. and Dargan, E. (2021) ‘Footfall signatures and volumes: Towards a classification of UK centres’, *Environment and Planning B: Urban Analytics and City Science*, 48(6), pp. 1495–1510. doi:[10.1177/2399808320911412](https://doi.org/10.1177/2399808320911412).

Ozan, E., Searcy, S., Geiger, B.C., Vaughan, C., Carnes, C., Baird, C. and Hipp, A. (2021) *State-of-the-Art Approaches to Bicycle and Pedestrian Counters*. Report FHWA/NC/2020-39. Raleigh, NC: North Carolina Department of Transportation. Available at: [NCDOT final report](https://connect.ncdot.gov/projects/research/RNAProjDocs/RP2020-39%20Final%20Report.pdf).

Philp, S., Dolega, L., Singleton, A. and Green, M. (2022) ‘Archetypes of footfall context: Quantifying temporal variations in retail footfall in relation to micro-location characteristics’, *Applied Spatial Analysis and Policy*, 15(1), pp. 161–187. doi:[10.1007/s12061-021-09396-1](https://doi.org/10.1007/s12061-021-09396-1).

Roberts, D.R. et al. (2017) ‘Cross-validation strategies for data with temporal, spatial, hierarchical, or phylogenetic structure’, *Ecography*, 40(8), pp. 913–929. doi:[10.1111/ecog.02881](https://doi.org/10.1111/ecog.02881).

Ryus, P. et al. (2014) *Guidebook on Pedestrian and Bicycle Volume Data Collection*. NCHRP Report 797. Washington, DC: Transportation Research Board.

Soundararaj, B., Cheshire, J. and Longley, P. (2020) ‘Estimating real-time high-street footfall from Wi-Fi probe requests’, *International Journal of Geographical Information Science*, 34(2), pp. 325–343. doi:[10.1080/13658816.2019.1587616](https://doi.org/10.1080/13658816.2019.1587616).

statsmodels developers (n.d.) *statsmodels 0.15.0 documentation: NegativeBinomial (discrete model); NegativeBinomial (GLM family); GLM*. Available at: [discrete NegativeBinomial](https://www.statsmodels.org/stable/generated/statsmodels.discrete.discrete_model.NegativeBinomial.html), [GLM NegativeBinomial family](https://www.statsmodels.org/stable/generated/statsmodels.genmod.families.family.NegativeBinomial.html) and [GLM](https://www.statsmodels.org/stable/generated/statsmodels.genmod.generalized_linear_model.GLM.html).

Taecharungroj, V. and Ntounis, N. (2025) ‘What amenities drive footfall in UK town centres? A machine learning approach using OpenStreetMap data’, *Environment and Planning B: Urban Analytics and City Science*, 52(6), pp. 1291–1309. doi:[10.1177/23998083241290343](https://doi.org/10.1177/23998083241290343).

Trasberg, T., Soundararaj, B. and Cheshire, J. (2021) ‘Using Wi-Fi probe requests from mobile phones to quantify the impact of pedestrian flows on retail turnover’, *Computers, Environment and Urban Systems*, 87, 101601. doi:[10.1016/j.compenvurbsys.2021.101601](https://doi.org/10.1016/j.compenvurbsys.2021.101601).

Ver Hoef, J.M. and Boveng, P.L. (2007) ‘Quasi-Poisson vs. negative binomial regression: How should we model overdispersed count data?’, *Ecology*, 88(11), pp. 2766–2772. doi:[10.1890/07-0043.1](https://doi.org/10.1890/07-0043.1).

Zeileis, A., Kleiber, C. and Jackman, S. (2008) ‘Regression models for count data in R’, *Journal of Statistical Software*, 27(8), pp. 1–25. doi:[10.18637/jss.v027.i08](https://doi.org/10.18637/jss.v027.i08).

*The Coca-Stefaniak (2013, p. 24) definition is quoted from Mumford et al. (2021).*
