
function News() {
  const newsItems = [
    {
      title: "India flags AI-assisted cyberattacks targeting financial firms",
      source: "Reuters",
      url: "https://www.reuters.com/legal/government/india-flags-chinese-linked-ai-tools-hacking-campaign-against-financial-firms-2026-11-05/",
    },
    {
      title: "Latest Technology News",
      source: "The Indian Express",
      url: "https://indianexpress.com/section/technology/",
    },
  ];

  return (
    <div style={{ flex: 1, padding: "25px", overflowY: "auto" }}>
      <h2>News</h2>

      {newsItems.map((item, index) => (
        <div key={index} style={{ padding: "15px 0" }}>
          <h3>{item.title}</h3>
          <p>{item.source}</p>
          <a href={item.url} target="_blank" rel="noreferrer">
            Read article
          </a>
        </div>
      ))}
    </div>
  );
}

export default News;
