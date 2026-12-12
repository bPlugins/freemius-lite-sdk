import { useEffect, useRef, useState } from "react";
import useWPAjax from "../../utils/useWPAjax";

const InitializeActivation = ({ info, nonce, pluginId }) => {
  const { install_secret_key, install_public_key, install_id, pending_activation = false } = info;
  const { data, isError, error, refetch } = useWPAjax("fs_lite_init_" + pluginId, { nonce, info, site: { install_id, id: install_id, plan_id: null, public_key: install_public_key, secret_key: install_secret_key } }, true);
  const payload = useRef({});
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (data) {
      const next_url = data?.config?.menu?.["first-path"] ? data.admin_url + data?.config?.menu?.["first-path"] : data.admin_url + 'plugins.php';
      window.location.href = next_url;
    }
  }, [data]);

  useEffect(() => {
    const request = {};
    if (pending_activation) {
      request.notice = {
        activation_pending: {
          message: `You should receive a confirmation email for {name} to your mailbox at {email}. Please make sure you click the button in that email to complete the opt-in.`,
          title: "Thanks!",
          type: "success",
          id: "activation_pending",
          dismissible: true,
          sticky: true,
        },
      };
    }
    payload.current = request;
    refetch(request);
  }, []);

  // The link has no valid nonce from this site's opt-in screen (an old email link, or a link from
  // somewhere else). The server saved nothing; the admin decides.
  if (isError && "confirm" === error && !confirming) {
    return <div id="fs_connect" className="wrap">
      <div className="fs-box-container" style={{ paddingTop: 0 }}>
        <div className="fs-content">
          <h2 style={{ textAlign: "center" }}>Complete the opt-in?</h2>
          <p>This link connects this site to Freemius for usage tracking and update emails. Continue only if you opted in yourself, for example from the confirmation email. If you didn&apos;t, choose Cancel and nothing is saved.</p>
        </div>
        <div className="fs-actions">
          <a className="button button-secondary" href="plugins.php">Cancel</a>
          <button type="button" className="button button-primary" onClick={() => { setConfirming(true); refetch({ ...payload.current, confirmed: 1 }); }}>Complete opt-in</button>
        </div>
      </div>
    </div>;
  }

  if (isError) {
    return <div id="fs_connect" className="wrap">
      <div className="fs-box-container" style={{ paddingTop: 0 }}>
        <div className="fs-content">
          <h2 style={{ textAlign: "center" }}>The opt-in could not be completed</h2>
          <p>The link is not valid. Nothing was saved. You can opt in again from the Plugins screen.</p>
        </div>
        <div className="fs-actions">
          <a className="button button-secondary" href="plugins.php">Back to Plugins</a>
        </div>
      </div>
    </div>;
  }

  return <div style={{ display: "flex", justifyContent: 'center', alignItems: 'center', height: '85vh' }}>
    <svg height="100px" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect fill="#2F29FF" stroke="#2F29FF" stroke-width="20" width="30" height="30" x="25" y="85"><animate attributeName="opacity" calcMode="spline" dur="2" values="1;0;1;" keySplines=".5 0 .5 1;.5 0 .5 1" repeatCount="indefinite" begin="-.4"></animate></rect><rect fill="#2F29FF" stroke="#2F29FF" stroke-width="20" width="30" height="30" x="85" y="85"><animate attributeName="opacity" calcMode="spline" dur="2" values="1;0;1;" keySplines=".5 0 .5 1;.5 0 .5 1" repeatCount="indefinite" begin="-.2"></animate></rect><rect fill="#2F29FF" stroke="#2F29FF" stroke-width="20" width="30" height="30" x="145" y="85"><animate attributeName="opacity" calcMode="spline" dur="2" values="1;0;1;" keySplines=".5 0 .5 1;.5 0 .5 1" repeatCount="indefinite" begin="0"></animate></rect></svg>
  </div>;
};

export default InitializeActivation;
