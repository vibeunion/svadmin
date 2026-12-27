/**
 * Horizon-16 `h16-8`: Deterministic OpenUI Agent Guide & Contract Exporter (`generateOpenUIAgentGuide`).
 *
 * Produces a self-contained, token-budgeted Markdown & system-prompt guide from any `SurfaceCatalog`
 * (including `ExtendedSurfaceCatalog` custom widgets, slot rules, custom `@Functions`, and actions).
 */

import { createCompactOpenUISignatureManifest, type CompactWidgetSignature } from './openui-compact.js';
import { buildAcyclicContainerUnionTiers } from './openui-container-refs.js';
import { openuiChatSurfaceCatalog } from './openui-chat-catalog.js';
import { formatOpenUIToolSpecsMarkdown, type OpenUIToolSpec } from './openui-mcp-tools.js';
import type {
  OpenUIExtendedActionSpec,
  OpenUIExtendedFunctionDescriptor,
} from './openui-v1-envelope.js';
import type { SurfaceCatalog, SurfacePolicy } from './types.js';

export interface OpenUIAgentGuideOptions {
  readonly catalog?: SurfaceCatalog;
  readonly policy?: SurfacePolicy;
  readonly tools?: readonly OpenUIToolSpec[];
  readonly title?: string;
  readonly includeExamples?: boolean;
  readonly editMode?: boolean;
  readonly inlineFenceMode?: boolean;
}

export interface OpenUIAgentGuideDocument {
  readonly catalogVersion: string;
  readonly widgetCount: number;
  readonly containerWidgetTypes: readonly string[];
  readonly leafWidgetTypes: readonly string[];
  readonly signatures: readonly CompactWidgetSignature[];
  readonly estimatedTokens: number;
  readonly markdown: string;
  readonly systemPrompt: string;
  toString(): string;
}

export function generateOpenUIAgentGuide(
  options: OpenUIAgentGuideOptions = {},
): OpenUIAgentGuideDocument {
  const catalog = options.catalog ?? openuiChatSurfaceCatalog;
  const signatures = createCompactOpenUISignatureManifest(catalog);
  const tiers = buildAcyclicContainerUnionTiers(catalog);
  const heading = options.title?.trim() || `OpenUI Agent Contract (${catalog.version})`;

  const sections: string[] = [
    `# ${heading}`,
    '',
    '## 1. Statement & Root Grammar',
    '- Emit line-oriented OpenUI Lang assignments (`lhs = Callee(arg1, arg2, ...)`).',
    '- Either declare `root = Surface(surfaceId, title, [sourceRefs], [widgetRefs], gap?)` or assign any registered widget constructor directly to `root = Widget(...)`.',
    '- Expand dynamic collections with `rowsEach = @Each(collection, "item", WidgetCtor("row", item.title, ...))` or inline `[@Each(...)]` inside `Stack`, `Grid`, `Card`, `Tabs`, `Collapse`, or `Split` containers.',
    '- Never output raw HTML, `<script>`, arbitrary JavaScript, or SQL.',
    '',
    `## 2. Registered Widget Signatures (${signatures.length})`,
    ...signatures.map((sig) => `- \`${sig.signatureLine}\``),
  ];

  if (options.includeExamples !== false) {
    const exampleLines: string[] = [];
    for (const widget of catalog.widgets) {
      const sample = widget.examples?.[0];
      const sig = signatures.find((s) => s.widgetType === widget.type);
      if (sample && sig) {
        exampleLines.push(`- \`${sig.openUiName}(${JSON.stringify(`${widget.type}_1`)}, ${JSON.stringify(sample)})\``);
      }
    }
    if (exampleLines.length > 0) {
      sections.push('', '## 3. Canonical Widget Examples', ...exampleLines.slice(0, 12));
    }
  }

  sections.push(
    '',
    '## 4. Reactivity, Validation & Actions',
    '- Declare reactive state via `$filter = Param("string"|"number"|"boolean"|"enum", defaultValue, label?, options?)`.',
    '- Cross-filter queries via `bf = BindFilter(sourceId, field, operator, "$filter")` and conditional visibility via `vw = VisibleWhen(widgetId, "$filter", operator, value?)`.',
    '- `SurfaceForm` enforces 9 zero-eval declarative validation rules (`required`, `requiredWhen`, `min`/`max`, `minLength`/`maxLength`, `pattern`, `email`, `url`, `numeric`, `custom`) and syncs live `formValues` to `@ToAssistant`.',
    '- Built-in zero-eval formatting & control-flow stdlib: `@FormatNumber(n, digits?, locale?)`, `@FormatCurrency(n, currency?, locale?, decimals?)`, `@FormatPercent(n, decimals?, scale?)`, `@FormatCompact(n, locale?)`, `@FormatDate(isoOrMs, pattern?)`, `@RelativeTime(isoOrMs, nowMs?)`, `@Upper(s)`, `@Lower(s)`, `@Join(arr, sep?)`, `@Slice(arr, start, end?)`, `@Unique(arr, field?)`, `@Contains(target, needle)`, `@Coalesce(...values)`, `@If(cond, thenVal, elseVal?)`, `@Truncate(text, maxChars?, ellipsis?)`, `@Clamp(val, min, max)`, `@DeltaPercent(cur, prev, decimals?)`, `@FormatBytes(bytes, decimals?)`, `@FormatDuration(val, unit?)`, `@Get(obj, path, fallback?)`, `@First(arr, fallback?)`, `@Last(arr, fallback?)`, `@Switch(val, c1, r1, ..., default?)`, `@Trim(s)`, `@Replace(s, find, rep)`, `@Split(s, sep?, max?)`, `@StartsWith(s, pre)`, `@EndsWith(s, suf)`, `@PadStart(s, len, ch?)`, `@IsEmpty(v)`, `@Length(v)`, `@Keys(o)`, `@Values(o)`, `@Entries(o)`, `@Has(t, k)`, `@Compact(a)`, `@Reverse(a)`, `@PercentOf(p, tot, dec?)`, `@Default(v, fb)`, `@Median(rows, field?)`, `@Percentile(rows, p, field?)`, `@Rate(cnt, sec, dec?)`, `@Range(start, end, step?)`, `@Chunk(arr, size)`, `@Flatten(arr)`, `@Pick(target, keys)`, `@Omit(target, keys)`, `@CountBy(rows, field)`, `@SumBy(rows, groupField, valueField)`, `@IndexBy(rows, keyField)`, `@PluckUnique(rows, field)`, `@DateDiff(end, start, unit?)`, `@FormatSigned(n, dec?)`, `@ClampPercent(val, max?)`, `@ToNumber(val, fb?)`, `@Partition(rows, field, val)`, `@Difference(a, b)`, `@Intersect(a, b)`, `@StdDev(rows, field?)`, `@ZScore(val, mean, sd)`, `@WindowDelta(rows, field?)`, `@Slugify(s)`, `@PadEnd(s, len, ch?)`, `@WeightedAvg(rows, valField, wtField, dec?)`, `@Normalize(val, min, max, dec?)`, `@Cagr(end, start, periods, dec?)`, `@Jaccard(a, b, dec?)`, `@ZipObject(keys, vals)`, `@Initials(name, max?)`, `@MaskMiddle(s, head?, tail?, mask?)`, `@QueryString(obj)`, `@Ema(rows, alpha?, field?)`, `@Outliers(rows, field?, zCut?)`, `@Correlation(rows, xField, yField, dec?)`, `@CosineSim(vecA, vecB, dec?)`, `@GroupCountPct(rows, field, dec?)`, `@ExtractDomain(url)`, `@FormatOrdinal(n)`, `@TitleCase(s)`, `@Npv(rate, cfs, dec?)`, `@Pmt(rate, nper, pv, dec?)`, `@Histogram(rows, bins?, field?)`, `@Pareto(rows, lblField, valField, dec?)`, `@RankBy(rows, field, dir?)`, `@EditDistance(a, b)`, `@FuzzyRatio(a, b, dec?)`, `@FormatSla(mins)`, `@SemverCompare(vA, vB)`, `@Irr(cfs, dec?)`, `@PaybackPeriod(cfs, dec?)`, `@MinMaxScale(rows, field?, minT?, maxT?, dec?)`, `@FreqTable(rows, field, lim?, dec?)`, `@KeyJoin(left, right, lKey, rKey, pre?)`, `@RedactSensitive(text)`, `@ParseCronSummary(expr)`, `@CidrContains(cidr, ip)`, `@IsValidEmail(s)`, `@IsValidUuid(s)`, `@ShannonEntropy(s, dec?)`, `@ByteLength(s)`, `@Base64UrlEncode(s)`, `@DiffKeys(left, right)`, `@FormatLatency(ms, dec?)`, `@Fnv1aHash(s)`, `@JsonPointer(obj, ptr, fb?)`, `@EstimateTokens(s)`, `@FormatRate(cnt, unit?, dec?)`, `@HumanizeBytesDelta(after, before)`, `@GroupSum(rows, gField, vField)`, `@MovingAvg(rows, win?, field?)`, `@MaskEmail(email)`, `@ParseUri(uri)`, `@SemverSatisfies(ver, range)`, `@FormatRatio(num, den, dec?)`, `@HhiIndex(rows, field?, scale?)`, `@TopN(rows, n, field?, dir?)`, `@CoalesceEmpty(...vals)`, `@FormatBool(val, tLbl?, fLbl?)`, `@TruncateMiddle(s, max?, sep?)`, `@DrainEtaMinutes(lag, outRate, inRate?, dec?)`, `@DaysUntil(target, now?)`, `@IsExpired(target, now?)`, `@HttpStatusClass(code)`, `@MaskSecret(secret, prefixLen?)`, `@GroupMax(rows, gField, vField)`, `@GroupMin(rows, gField, vField)`, `@CumSum(rows, field?, dec?)`, `@RiskBand(likelihood, impact)`, `@FormatCron(expr)`, `@CertStatus(days, warnDays?)`, `@ChecksumShort(digest, hexLen?)`, `@StreakCount(rows, target, field?)`, `@GroupAvg(rows, gField, vField, dec?)`, `@NormalizedEntropy(rows, field?, dec?)`, `@ClampRange(rows, min, max, field?)`, `@LiftPercent(treat, ctrl, dec?)`, `@ConfidenceBand(pVal)`, `@RpoStatus(rpoMin, targetMin?)`, `@TtlHumanize(sec)`, `@FormatStorageGb(gb, dec?)`, `@GroupMedian(rows, gField, vField, dec?)`, `@RollingDelta(rows, field?, dec?)`, `@Winsorize(rows, loQ?, hiQ?, field?)`, `@PoolSaturation(active, max, wait?)`, `@LagSeverity(lagMs, warnMs?, critMs?)`, `@SpendVariancePct(actual, exp, dec?)`, `@FormatWalLag(bytes, dec?)`, `@ApdexScore(sat, tol, tot, dec?)`, `@GroupCount(rows, gField)`, `@RatePerMinute(cnt, sec, dec?)`, `@MinMaxNormalize(rows, field?, dec?)`, `@CacheHitRatio(hits, tot, dec?)`, `@ReplicaHealthPct(ready, des, dec?)`, `@FreshnessStatus(lagMin, slaMin)`, `@BandwidthSavedGb(totGb, hitPct, dec?)`, `@HpaHeadroomPct(cur, max, dec?)`, `@PolicyCoveragePct(enf, tot, dec?)`, `@DistinctCount(rows, field?)`, `@WeightedScore(items, vField?, wField?, dec?)`, `@ContrastRatio(lumA, lumB, dec?)`, `@WcagComplianceGrade(ratio, largeText?)`, `@TokenCoveragePct(compliant, tot, dec?)`, `@BundleBudgetPct(actualKb, budgetKb, dec?)`, `@StyleZeroScore(zeroFiles, totFiles, violations?)`, `@RemToPx(rem, rootPx?)`, `@GroupRange(rows, gField, vField)`, `@ZScoreOutliers(series, threshold?)`, `@ErrorRatePct(err, tot, dec?)`, `@RecallGapPct(act, tgt, dec?)`, `@RetentionCompliant(retDays, minDays, worm?)`, `@CompressionRatio(raw, comp, dec?)`, `@ThroughputRps(reqs, sec, dec?)`, `@MtlsStrictPct(strict, tot, dec?)`, `@GroupMinMax(rows, gField, vField)`, `@MovingDeltaPct(rows, field?, dec?)`, `@ErrorBudgetRemainingPct(actPct, tgtPct, dec?)`, `@BurnRateMultiplier(err, tot, tgtPct, dec?)`, `@CvssSeverityBand(score)`, `@QuotaUtilizationPct(used, lim, dec?)`, `@MttrCompliance(recSec, tgtSec, passed?)`, `@EpssRiskTier(epssPct, cvss?)`, `@GroupWeightedMean(rows, gField, vField, wField, dec?)`, `@EmaSeries(rows, alpha?, field?, dec?)`, `@DoraTier(dep, lead, cfr, mttr)`, `@VramHeadroomPct(usedGb, totGb, dec?)`, `@WafBlockRatePct(blk, tot, dec?)`, `@GpuEfficiencyScore(smPct, vramPct, dec?)`, `@ChangeFailureStatus(cfrPct, maxPct?)`, `@FormatDurationHours(hrs, dec?)`, `@GroupRatio(rows, gField, numField, denField, dec?)`, `@ZScoreNormalize(rows, field?, dec?)`, `@ChargebackSharePct(unit, tot, dec?)`, `@BudgetBurnStatus(act, bgt, warnRatio?)`, `@DqPassRatePct(evalRows, failRows, dec?)`, `@OncallCoverageStatus(hrs, inc?, hasSec?)`, `@TtftSloGrade(ttftMs, fastMs?, maxMs?)`, `@TrafficSplitValid(rows, wField?, tol?)`, `@GroupSharePct(rows, gField, vField, dec?)`, `@IqrBounds(rows, field?, mult?, dec?)`, `@IndexBloatSeverity(bloatPct, scans?, thresh?)`, `@BloatReclaimMb(sizeMb, bloatPct, dec?)`, `@SeqScanRatioPct(seqScans, idxScans, dec?)`, `@ShadowParityStatus(mismatchPct, latDeltaMs?, divCnt?, maxPct?)`, `@PsiDriftBand(psi, watchCut?, driftCut?)`, `@RtoRpoCompliant(mRtoMin, tRtoMin, mRpoSec, tRpoSec, checksumOk?)`, `@GroupStdDev(rows, gField, vField, dec?)`, `@WeightedQuantile(rows, q, vField, wField, dec?)`, `@SlsaProvenanceVerdict(level, signed, hermetic?, minLevel?)`, `@DlqPoisonRatePct(dlqCnt, procCnt, dec?)`, `@NoisyNeighborScore(burstRps, baseRps, throttlePct?, dec?)`, `@NdcgGrade(ndcg10, mrr10?, zeroPct?)`, `@ExponentialBackoffMs(attempt, baseMs?, maxMs?)`, `@TokenCostUsd(inTok, outTok, inPrice, outPrice, cachedTok?, dec?)`, `@GroupCvPct(rows, gField, vField, dec?)`, `@TopKSharePct(rows, k, vField?, dec?)`, `@WalSlotRiskVerdict(retMb, maxMb, active?, warnRatio?)`, `@SunsetUrgencyBand(days, callers?, immDays?)`, `@ZeroTrustScorePct(mtls, fde, edr, tot, dec?)`, `@CostSpikeSigma(obsUsd, baseUsd, sdUsd?, dec?)`, `@CidrHostCapacity(cidrOrPrefix)`, `@DurationHumanize(ms)`, `@GroupIqr(rows, gField, vField, dec?)`, `@Pareto80Count(rows, vField?, thresh?)`, `@SsrfHostRisk(urlOrHost, reqTls?)`, `@FlagBlastSeverity(exp, tot, errBps, svcs?)`, `@LockContentionVerdict(waitMs, waiters?, mode?)`, `@CarbonGridBand(gCo2Kwh, renPct?)`, `@ByteSizeHumanize(bytes, iec?, dec?)`, `@SlugifyIdentifier(text, maxLen?)`, `@GroupHarmonicMean(rows, gField, vField, dec?)`, `@GiniCoefficient(rows, vField?, dec?)`, `@PartitionSkewVerdict(maxLag, medLag, urp?)`, `@PdbDrainVerdict(allow, des, cur)`, `@OauthScopeRisk(ttlHrs, rot, wild?)`, `@CommitmentCoverageGrade(commUsd, eligUsd, wasteUsd?)`, `@PortRangeClass(portOrRange)`, `@RegexSafetyVerdict(pattern)`, `@GroupGeometricMean(rows, gField, vField, dec?)`, `@TheilEntropyIndex(rows, vField?, dec?)`, `@SpiffeTrustVerdict(ttlMin, bundleHrs, fedOk?)`, `@GraphqlComplexityVerdict(depth, maxDepth, cost, budget, fanout?)`, `@StorageTierSavingsPct(hotTb, coldTb, hotPrice?, coldPrice?, dec?)`, `@NoisyNeighborVerdict(burstRps, quotaRps, cpuPct?, throttlePct?)`, `@HttpHeaderSecurityRisk(name, val?)`, `@UrnBlastRadius(urn)`, `@JainsFairnessIndex(rows, vField?, dec?)`, `@CoefficientOfVariation(rows, vField?, dec?)`, `@BgpSessionVerdict(accPfx, maxPfx, flaps1h?, est?)`, `@WasmSandboxVerdict(memMb, limMb, traps?, fuelPct?)`, `@PiiMaskingVerdict(tier, masked, enc?)`, `@ReplicaRoutingVerdict(lagMs, maxMs, ok?)`, `@MimeSecurityRisk(mime)`, `@HashDigestStrength(digest)`, `@HarmonicMean(rows, vField?, dec?)`, `@MeanAbsoluteDeviation(rows, vField?, dec?)`, `@RaftQuorumVerdict(totVoters, okVoters, fsyncMs?, quotaPct?)`, `@VexExploitPriority(cvss, epssPct, kev?, vex?)`, `@ConsumerRebalanceHealth(lag, reb1h, pollPct?)`, `@KvCachePressureVerdict(kvPct, preemptMin, hitPct?)`, `@HostnameSecurityRisk(host)`, `@EnvVarInjectionRisk(envKey)`, `@GeometricMean(rows, vField?, dec?)`, `@WinsorizedMean(rows, trimRatio?, vField?, dec?)`, `@EbpfOverheadVerdict(cpuPct, dropPct, insnPct?)`, `@JwksRotationVerdict(ageDays, maxDays?, hasStandby?)`, `@MergeTreePartsVerdict(parts, thresh?, backlogMb?)`, `@WorkflowReplayVerdict(stuck, nonDet, dlq?)`, `@MacAddressClass(mac)`, `@JwtAlgSecurityVerdict(jwtOrAlg)`, `@RootMeanSquare(rows, vField?, dec?)`, `@MidrangeValue(rows, vField?, dec?)`, `@CniPolicyDropVerdict(pps, denied?, enforce?)`, `@PgPoolQueueVerdict(waiting, active, maxPool?, waitMs?)`, `@OtelBackpressureVerdict(fillPct, refusedPct?, errs?)`, `@GitopsSyncDriftVerdict(drifted, degraded?, selfHeal?)`, `@OciImagePinVerdict(imageRef)`, `@SshKeyStrengthVerdict(sshKey)`, `@TrimeanValue(rows, vField?, dec?)`, `@QuartileSkewness(rows, vField?, dec?)`, `@VaultLeaseVerdict(expiring, failed?, roots?)`, `@ClusterSlotSkewVerdict(migrating, evicted?, memPct?)`, `@StoragePgHealthVerdict(degraded, slowOps?, fillPct?)`, `@AdmissionWebhookVerdict(blocked, p99Ms?, failOpen?)`, `@SpiffeIdScopeVerdict(spiffeUri)`, `@IbanMod97Verdict(ibanText)`, `@MidhingeValue(rows, vField?, dec?)`, `@MedianAbsoluteDeviation(rows, vField?, dec?)`, `@JetstreamConsumerVerdict(ack, redeliv?, maxAck?)`, `@IcebergSmallFileVerdict(smallPct, deletes?, snaps?)`, `@RayObjectSpillVerdict(plasmaPct, spillMb?, pendingGpu?)`, `@ContainerVulnGateVerdict(critFix, epssPct?, kev?)`, `@K8sQuantityBytes(qty)`, `@DidMethodVerdict(did)`, `@BowleySkewness(rows, vField?, dec?)`, `@QuartileDispersionCoeff(rows, vField?, dec?)`, `@SpeculativeAcceptVerdict(acceptPct, speedup?, draftK?)`, `@EnvoyOutlierVerdict(ejectedPct, overflows?, panicPct?)`, `@CosignRekorVerdict(verified, rekorOk?, unsigned?)`, `@RebacCheckDepthVerdict(depth, lagMs?, cycles?)`, `@CelExpressionSafetyVerdict(cel)`, `@KafkaTopicUriVerdict(uri)`, `@PemBundleSafetyVerdict(pem)`, `@TrimmedRangeValue(rows, trim?, vField?, dec?)`, `@VectorSegmentBacklogVerdict(unindexed, recallPct?, mmapPct?)`, `@FlinkCheckpointVerdict(bpPct, alignMs?, failed?)`, `@LlmRouterTpmVerdict(tpmPct, count429?, cooldown?)`, `@RuntimeSyscallDriftVerdict(crit, warn?, dropPct?)`, `@GraphqlSelectionRiskVerdict(query)`, `@RedisUriSecurityVerdict(uri)`, `@CspPolicySecurityVerdict(csp)`, `@InterdecileRangeValue(rows, vField?, dec?)`, `@QdrantPayloadDriftVerdict(scanMs, tombPct?, fields?)`, `@RadixCacheHitVerdict(hitPct, evictRate?, waitMs?)`, `@MeshRetryBudgetVerdict(srPct, retryPct?, skew?)`, `@TetragonKprobeVerdict(sigkills, unpinned?, lossPct?)`, `@TraceparentSpecVerdict(hdr)`, `@CorsOriginSecurityVerdict(policy)`, `@PromqlCardinalityVerdict(expr)`, `@GastwirthLocationValue(rows, vField?, dec?)`, `@WeaviateShardQuorumVerdict(lagMs, asyncCnt?, ready?)`, `@TritonBatchQueueVerdict(qMs, fillPct?, rejRate?)`, `@KarpenterDriftVerdict(driftCnt, pdbCnt?, cpuPct?)`, `@OpaBundleLatencyVerdict(evalMs, ageSec?, signed?)`, `@CloudEventsEnvelopeVerdict(spec)`, `@JsonPatchSafetyVerdict(patch)`, `@SystemdSandboxingVerdict(unit)`, `@MoorsOctileKurtosis(rows, vField?, dec?)`, `@TypesenseShardMemoryVerdict(ramPct, qBatch?, lagDocs?)`, `@BentoAdaptiveBatchVerdict(waitMs, batchSz?, shedRate?)`, `@ArgoCanaryAnalysisVerdict(failedRuns, errDelta?, weight?)`, `@VaultLeaseRenewalVerdict(ttlSec, revCnt?, jitterOk?)`, `@AsyncApiChannelVerdict(spec)`, `@KyvernoPolicyPostureVerdict(policy)`, `@PgBouncerPoolSizingVerdict(cfg)`, `@MidhingeLocationValue(rows, vField?, dec?)`, `@MeilisearchTaskLagVerdict(tasks, ageSec?, lmdbPct?)`, `@ModalColdStartVerdict(coldMs, warmCnt?, snapHitPct?)`, `@KedaScalerLagVerdict(lag, activeRep?, maxRep?)`, `@StepcaRenewalDriftVerdict(remHrs, fail1h?, ocspOk?)`, `@OpenFeatureRolloutVerdict(rule)`, `@SystemdTimerJitterVerdict(timer)`, `@NginxKeepaliveVerdict(cfg)`, `@OctileSkewnessValue(rows, vField?, dec?)`, `@DaprActorSkewVerdict(skewPct, lockMs, qDepth?)`, `@LancedbRecallDriftVerdict(recallPct, frags, p99Ms?)`, `@RedpandaRackSkewVerdict(skewPct, violations, lagMb?)`, `@CorednsServfailVerdict(servfailPct, ndotsRatio, hitPct?)`, `@GatewayHttpRouteTimeoutVerdict(spec)`, `@WireGuardPeerTunnelVerdict(spec)`, `@OpenApiWebhookSecurityVerdict(spec)`, `@DecileTailRatioValue(rows, field?)`, `@ClickhousePartsBacklogVerdict(parts, mbs?, muts?)`, `@VitessVreplicationLagVerdict(lagSec, vdiff?, copyPct?)`, `@CockroachRangeLeaseVerdict(skewPct, underRep?, hlcMs?)`, `@RayPlacementPendingVerdict(bundles, spillPct?, gcsMs?)`, `@OAuth2PkceGrantVerdict(spec)`, `@K8sPdbDrainSafetyVerdict(spec)`, `@ClickhouseOrderKeyVerdict(spec)`, `@TrimmedMidhingeValue(rows, field?, dec?)`, `@TikvRegionHotspotVerdict(qps, lagMs?, compactGb?)`, `@PulsarBacklogQuotaVerdict(quotaPct, ageSec?, dlq?)`, `@DragonflyTieringVerdict(ramPct, ssdMs?, evict?)`, `@SlurmGpuPreemptionVerdict(queued, preempt?, drained?)`, `@WebAuthnRpSecurityVerdict(spec)`, `@K8sNetpolEgressVerdict(spec)`, `@PgLogicalSlotSafetyVerdict(spec)`, `@WinsorizedMidrangeValue(rows, field?, alpha?, dec?)`, `@CephPgScrubVerdict(deg, ageH?, osdPct?)`, `@PinotRealtimeLagVerdict(lag, commitMs?, paused?)`, `@HarborVulnGateVerdict(crit, highFix?, signed?)`, `@OpenbaoPkiRotationVerdict(days, crlMin?, acmeFail?)`, `@SigstoreCosignPolicyVerdict(spec)`, `@EnvoyOutlierCircuitVerdict(spec)`, `@S3ObjectLockRetentionVerdict(spec)`, `@TrimeanStatisticValue(rows, field?, dec?)`, `@EtcdMvccQuotaVerdict(quotaPct, revs?, walMs?)`, `@NatsJetstreamAckVerdict(pending, redeliv?, raftLag?)`, `@CiliumBpfMapVerdict(ctPct, natDrops?, denyRate?)`, `@TemporalTaskQueueVerdict(s2sMs, missPct?, deadlocks?)`, `@SpiffeSvidFederationVerdict(spec)`, `@KafkaTopicRetentionAclVerdict(spec)`, `@OtelCollectorTailSamplingVerdict(spec)`, `@MidhingeIqrRatioValue(rows, field?, dec?)`, `@ArgoCdSyncDriftVerdict(drift, hooks?, ageMin?)`, `@VitessTabletLagVerdict(lagSec, thrQps?, prsFail?)`, `@LinkerdRetryBudgetVerdict(usedPct, p99Ms?, tripped?)`, `@RayPlasmaSpillVerdict(spillGib, pendPg?, oom?)`, `@KyvernoAdmissionPolicyVerdict(spec)`, `@ValkeyClusterFailoverVerdict(spec)`, `@PrometheusCardinalityGuardVerdict(spec)`, `@BowleyQuantileSkewnessValue(rows, field?, dec?)`, `@CertmanagerRenewalVerdict(ttlHours, fails?, ageMin?)`, `@IcebergDeleteAmplificationVerdict(eqDel, smallPct?, mfMib?)`, `@EnvoyAiTpmThrottleVerdict(usedPct, drops?, pcRatio?)`, `@KedaHpaThrashVerdict(ev, errs?, cooldown?)`, `@CertmanagerIssuerPolicyVerdict(spec)`, `@IcebergCompactionSafetyVerdict(spec)`, `@EnvoyAiRatelimitPolicyVerdict(spec)`, `@YuleKendallSkewnessValue(rows, field?, dec?)`, `@ExternalSecretsSyncVerdict(ageMin, fails?, r429?)`, `@FlinkCheckpointBackpressureVerdict(bpPct, fails?, stateGib?)`, `@CnpgWalQuorumVerdict(syncReady, walFiles?, lagMb?)`, `@CrossplaneCompositionDriftVerdict(drifted, errs?, ageMin?)`, `@ExternalSecretsStorePolicyVerdict(spec)`, `@FlinkCheckpointPolicyVerdict(spec)`, `@CnpgClusterPolicyVerdict(spec)`, `@MoorsOctileKurtosisExcessValue(rows, field?, dec?)`.',
    '- Supported action tags: `@Set("$param", value)`, `@Reset("$param")`, `@Run(targetId, payload?)`, `@ToAssistant(prompt, context?)`, `@OpenUrl("https://...")`.',
  );

  const customRecord = catalog as unknown as Record<string, unknown>;
  const slotMap =
    customRecord['slotAllowedWidgetTypes'] && typeof customRecord['slotAllowedWidgetTypes'] === 'object'
      ? (customRecord['slotAllowedWidgetTypes'] as Readonly<Record<string, readonly string[]>>)
      : {};
  const slotEntries = Object.entries(slotMap);
  if (slotEntries.length > 0) {
    sections.push(
      '',
      '## 5. Container Slot Constraints',
      ...slotEntries.map(([slot, types]) => `- \`${slot}\`: ${types.join(' | ')}`),
    );
  }

  const customFunctions = Array.isArray(customRecord['customFunctions'])
    ? (customRecord['customFunctions'] as readonly OpenUIExtendedFunctionDescriptor[])
    : [];
  if (customFunctions.length > 0) {
    sections.push(
      '',
      '## 6. Custom Computed Functions',
      ...customFunctions.map((fn) => `- \`${fn.signature ?? `${fn.name}(...)`}\`: ${fn.description}`),
    );
  }

  const customActions = Array.isArray(customRecord['customActions'])
    ? (customRecord['customActions'] as readonly OpenUIExtendedActionSpec[])
    : [];
  if (customActions.length > 0) {
    sections.push(
      '',
      '## 7. Custom Host Actions',
      ...customActions.map((act) => `- \`${act.name}(${(act.args ?? []).join(', ')})\`${act.description ? `: ${act.description}` : ''}`),
    );
  }

  if (options.policy && Object.keys(options.policy.resources).length > 0) {
    sections.push(
      '',
      '## 8. Authorized Resource Policy',
      ...Object.entries(options.policy.resources).map(([res, rule]) => {
        const filters = rule.filterFields?.length ? ` filters=[${rule.filterFields.join(',')}]` : '';
        const sorts = rule.sortFields?.length ? ` sorts=[${rule.sortFields.join(',')}]` : '';
        return `- \`${res}\`: read=[${rule.readFields.join(',')}]${filters}${sorts} maxPageSize=${rule.maxPageSize ?? 50}`;
      }),
    );
  }

  if (options.tools && options.tools.length > 0) {
    sections.push(...formatOpenUIToolSpecsMarkdown(options.tools));
  }

  if (options.editMode) {
    sections.push('', '## Incremental Delta Mode', '- Emit only changed or newly added `lhs = Callee(...)` statements.');
  }
  if (options.inlineFenceMode) {
    sections.push('', '## Inline Fence Mode', '- Wrap OpenUI Lang statements inside a ```openui code fence.');
  }

  const markdown = sections.join('\n');
  const estimatedTokens = Math.max(1, Math.ceil(markdown.length / 4));

  return {
    catalogVersion: catalog.version,
    widgetCount: catalog.widgets.length,
    containerWidgetTypes: tiers.containerWidgetTypes,
    leafWidgetTypes: tiers.leafWidgetTypes,
    signatures,
    estimatedTokens,
    markdown,
    systemPrompt: markdown,
    toString: () => markdown,
  };
}
