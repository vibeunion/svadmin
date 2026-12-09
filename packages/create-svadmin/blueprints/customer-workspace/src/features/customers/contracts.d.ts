import { Type, type Static } from 'typebox';
export declare const customerInput: Type.TObject<{
    name: Type.TString;
    contact: Type.TString;
    email: Type.TString;
    status: Type.TUnion<[Type.TLiteral<"potential">, Type.TLiteral<"active">, Type.TLiteral<"paused">]>;
    owner: Type.TString;
    notes: Type.TString;
}>;
export declare const customerRecord: Type.TObject<{
    name: Type.TString;
    contact: Type.TString;
    email: Type.TString;
    status: Type.TUnion<[Type.TLiteral<"potential">, Type.TLiteral<"active">, Type.TLiteral<"paused">]>;
    owner: Type.TString;
    notes: Type.TString;
    id: Type.TString;
}>;
export type Customer = Static<typeof customerRecord>;
export declare const customers: import("@svadmin/core").ResourceContract<{
    readonly record: Type.TObject<{
        name: Type.TString;
        contact: Type.TString;
        email: Type.TString;
        status: Type.TUnion<[Type.TLiteral<"potential">, Type.TLiteral<"active">, Type.TLiteral<"paused">]>;
        owner: Type.TString;
        notes: Type.TString;
        id: Type.TString;
    }>;
    readonly create: Type.TObject<{
        name: Type.TString;
        contact: Type.TString;
        email: Type.TString;
        status: Type.TUnion<[Type.TLiteral<"potential">, Type.TLiteral<"active">, Type.TLiteral<"paused">]>;
        owner: Type.TString;
        notes: Type.TString;
    }>;
    readonly update: Type.TObject<{
        name: Type.TOptional<Type.TString>;
        contact: Type.TOptional<Type.TString>;
        email: Type.TOptional<Type.TString>;
        status: Type.TOptional<Type.TUnion<[Type.TLiteral<"potential">, Type.TLiteral<"active">, Type.TLiteral<"paused">]>>;
        owner: Type.TOptional<Type.TString>;
        notes: Type.TOptional<Type.TString>;
    }>;
}>;
export declare const followupInput: Type.TObject<{
    customerId: Type.TString;
    summary: Type.TString;
    owner: Type.TString;
    date: Type.TString;
}>;
export declare const followupRecord: Type.TObject<{
    customerId: Type.TString;
    summary: Type.TString;
    owner: Type.TString;
    date: Type.TString;
    id: Type.TString;
}>;
export type Followup = Static<typeof followupRecord>;
export declare const followups: import("@svadmin/core").ResourceContract<{
    readonly record: Type.TObject<{
        customerId: Type.TString;
        summary: Type.TString;
        owner: Type.TString;
        date: Type.TString;
        id: Type.TString;
    }>;
    readonly create: Type.TObject<{
        customerId: Type.TString;
        summary: Type.TString;
        owner: Type.TString;
        date: Type.TString;
    }>;
    readonly update: Type.TObject<{
        customerId: Type.TOptional<Type.TString>;
        summary: Type.TOptional<Type.TString>;
        owner: Type.TOptional<Type.TString>;
        date: Type.TOptional<Type.TString>;
    }>;
}>;
export declare const approvalInput: Type.TObject<{
    title: Type.TString;
    applicant: Type.TString;
    status: Type.TUnion<[Type.TLiteral<"pending">, Type.TLiteral<"approved">, Type.TLiteral<"rejected">]>;
    reason: Type.TString;
}>;
export declare const approvalRecord: Type.TObject<{
    title: Type.TString;
    applicant: Type.TString;
    status: Type.TUnion<[Type.TLiteral<"pending">, Type.TLiteral<"approved">, Type.TLiteral<"rejected">]>;
    reason: Type.TString;
    id: Type.TString;
}>;
export type Approval = Static<typeof approvalRecord>;
export declare const approvals: import("@svadmin/core").ResourceContract<{
    readonly record: Type.TObject<{
        title: Type.TString;
        applicant: Type.TString;
        status: Type.TUnion<[Type.TLiteral<"pending">, Type.TLiteral<"approved">, Type.TLiteral<"rejected">]>;
        reason: Type.TString;
        id: Type.TString;
    }>;
    readonly update: Type.TObject<{
        reason: Type.TString;
        status: Type.TUnion<[Type.TLiteral<"pending">, Type.TLiteral<"approved">, Type.TLiteral<"rejected">]>;
    }>;
}>;
export declare const workspaceSettings: import("@svadmin/core").ResourceContract<{
    readonly record: Type.TObject<{
        id: Type.TString;
    }>;
}>;
