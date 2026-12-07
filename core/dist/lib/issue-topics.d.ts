export interface IssueTopicInput {
    id: string;
    subject: string;
    description?: string | null;
    status: string;
}
export interface TopIssueGroup {
    key: string;
    label: string;
    count: number;
    pendingCount: number;
    ticketIds: string[];
}
export declare function classifyIssueTopic(subject: string, description?: string | null): {
    key: string;
    label: string;
};
export declare function extractTopIssues(tickets: IssueTopicInput[]): TopIssueGroup[];
