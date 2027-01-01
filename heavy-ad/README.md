# Heavy ad diagnostic page

This is a diagnostic draft. It has not yet produced a classified ad frame or a
HeavyAdIntervention in the tested browser. Do not treat it as a validated trigger.

The parent page creates an iframe named `qa111200_heavy_ad_frame` after a button
press. Do not interact inside that frame. Its CPU workload is bounded to 30 seconds
and can be stopped from the parent. The page observes genuine intervention
reports and does not manufacture an intervention result.

An `/ads/` path, an advertising-looking filename, and a high CPU load do not prove
that the browser classified the frame as an advertisement. Before using this
page for an analytics check, independently establish that the actual child frame
is classified as an ad and that the browser really intervened. Test a new
navigation rather than relying on reload after an earlier intervention.

The page uses synthetic data. It does not collect identifiers, cookies, or report
data on a remote server. The page and its catalog links have been deployed.
Catalog search, category filtering, navigation, and frame resource loading were
checked after deployment. The ad classification and intervention prerequisites
remain unconfirmed.
