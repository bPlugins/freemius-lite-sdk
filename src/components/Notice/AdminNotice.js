import React from "react";
import useWPAjax from "../../utils/useWPAjax";

const AdminNotice = ({ title, message, nonce, slug }) => {
  const noticeRef = React.useRef(null);
  const { refetch: dismissNotice } = useWPAjax(`fs_notice_dismiss_${slug}`, { nonce }, true);

  React.useEffect(() => {
    const notice = noticeRef.current?.parentElement;
    if (!notice) {
      return undefined;
    }

    // WordPress adds the close button to notices when the page loads, before this one is drawn: ask for it now.
    // WordPress skips a notice that already has one.
    window.jQuery?.(document).trigger("wp-updates-notice-added");

    // Listen on the notice itself, so a click counts whenever the button was added. The request sends only the nonce.
    const onClick = (event) => {
      if (event.target.closest(".notice-dismiss")) {
        dismissNotice();
      }
    };
    notice.addEventListener("click", onClick);

    return () => notice.removeEventListener("click", onClick);
  }, []);

  return (
    <p ref={noticeRef} style={{ color: "green", fontSize: "15px" }}>
      {title ? <b>{title} </b> : ""}
      {message}
    </p>
  );
};

export default AdminNotice;
