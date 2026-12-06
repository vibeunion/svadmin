import { describe, expect, it } from 'vitest';
import * as primitives from './primitives/index.js';
import * as pro from './pro/index.js';
import * as enterprise from './enterprise/index.js';
import * as root from './index.js';

describe('@svadmin/ui layered exports', () => {
  it('exposes primitives, pro, and enterprise layer barrels cleanly', () => {
    expect(primitives.Button).toBe(root.Button);
    expect(primitives.Flex).toBe(root.Flex);
    expect(primitives.SpaceCompact).toBe(root.SpaceCompact);
    expect(primitives.confirmDialog).toBe(root.confirmDialog);
    expect(primitives.SkeletonAvatar).toBe(root.SkeletonAvatar);
    expect(primitives.Watermark).toBe(root.Watermark);

    expect(pro.AdminApp).toBe(root.AdminApp);
    expect(pro.AutoTable).toBe(root.AutoTable);
    expect(pro.AutoForm).toBe(root.AutoForm);
    expect(pro.ProCard).toBe(root.ProCard);

    expect(enterprise.ApprovalCenter).toBe(root.ApprovalCenter);
    expect(enterprise.WorkflowDesigner).toBe(root.WorkflowDesigner);
    expect(enterprise.DualApprovalGate).toBe(root.DualApprovalGate);
  });
});
