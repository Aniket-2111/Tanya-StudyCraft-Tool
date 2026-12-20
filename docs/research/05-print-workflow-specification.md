# 05 — Print Studio Workflow Specification

*Classification: Independently designed (`ID`). No proprietary pricing or fulfilment APIs were extracted or invented.*

## Privacy Exception Boundary
Unlike **FLOW Studio** and **PDF Tools** (which are 100% local-only with zero document uploads), physical printing requires sending the PDF and delivery address to an external fulfilment provider.

Therefore, StudyCraft Print Studio enforces:
1. **Strict Separation**: Lives exclusively under `/print` with a clear privacy exception banner.
2. **Explicit Consent Gate**: Users must tick explicit disclosure consent before generating any external handoff package or contacting a provider.
3. **Zero Internal Database**: StudyCraft stores zero print PDFs, zero customer addresses, and zero print orders on any backend server.
4. **Honest Provider Integration State**:
   - Calculates transparent **illustrative estimates** from configurable rates (B&W vs Colour, single/double-sided, paper type, loose vs wire spiral vs soft cover, copies, delivery fee).
   - Validates 6-digit Indian PIN code syntax locally and clearly labels live carrier serviceability as **unconfigured** until an authorised fulfilment provider adapter is connected.
   - Generates a downloadable **Order Specification Sheet (JSON/TXT)** and optional WhatsApp/email handoff message — **never** a fake payment/order confirmation.
5. **Tracking Disclosure**: Explains that live order history and tracking require an authorised external provider portal.
