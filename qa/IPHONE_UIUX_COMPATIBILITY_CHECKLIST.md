# iPhone UI/UX Compatibility Checklist

Physical iPhone testing is pending. This checklist is for future QA and is not proof of iPhone compatibility.

## Device Matrix Recommendation

- Small iPhone SE width
- Standard iPhone
- Large iPhone Pro Max

## Safe Areas

- [ ] Content avoids notch / Dynamic Island.
- [ ] Bottom navigation avoids home indicator overlap.
- [ ] Modal bottom sheets respect bottom safe area.
- [ ] Share sheet can scroll when content exceeds height.
- [ ] Offer detail bottom sheet is usable in portrait.

## Arabic RTL

- [ ] Bottom navigation labels are readable.
- [ ] Offer cards align correctly in RTL.
- [ ] Store cards align correctly in RTL.
- [ ] Detail sheets preserve Arabic reading order.
- [ ] Long Arabic text wraps without clipping.

## Text Scaling / Accessibility

- [ ] Default text scale works.
- [ ] Larger text scale does not break key flows.
- [ ] Buttons remain tappable.
- [ ] Badges/chips do not overlap.

## Keyboard Behavior

- [ ] Request store form fields stay visible.
- [ ] Login/OTP fields stay visible.
- [ ] Keyboard does not hide primary actions.

## Safari / External Links

- [ ] Merchant Panel link opens external browser.
- [ ] Browser can reach `http://<PC_IP>:3001` when on same Wi-Fi.
- [ ] Share/copy flows behave acceptably.

## iOS Network Considerations

- [ ] Local network access works from device.
- [ ] HTTP image loading works in debug/dev context.
- [ ] Production plan uses HTTPS.
- [ ] Backend API URL uses reachable host, not `localhost`.

## Public Browsing Screens

- [ ] Home screen no overflow.
- [ ] Offer cards two-column/grid/list layout no overflow.
- [ ] Uploaded offer images render.
- [ ] Store list renders.
- [ ] Store detail hero/cover area renders.
- [ ] Store page active offers render.
- [ ] Offer detail bottom sheet renders.
- [ ] Share sheet no overflow.

## Final Note

PENDING: founder cannot currently test on iPhone. Complete this checklist when physical iPhone access is available.
