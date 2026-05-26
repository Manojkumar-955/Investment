function ReferralTree({ nodes }) {
  if (!nodes || nodes.length === 0) {
    return <p>No referred users yet.</p>;
  }

  return (
    <ul className="referral-tree">
      {nodes.map((node) => (
        <li key={node.id}>
          <div className="referral-node">
            <div>{node.name}</div>
            <small>{node.email}</small>
          </div>
          {node.referrals && node.referrals.length > 0 && (
            <ReferralTree nodes={node.referrals} />
          )}
        </li>
      ))}
    </ul>
  );
}

export default ReferralTree;
