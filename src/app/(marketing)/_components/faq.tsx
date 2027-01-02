import { Accordion, AccordionItem } from "@/components/ui/accordion";

const questions = [
  {
    id: "about",
    title: "What is Make My Marriage?",
    answer:
      "Make My Marriage is a shared wedding planning platform for Indian couples and their families. It brings ceremonies, guest lists, RSVPs, expenses and tasks into one place. This preview shows what’s coming, using a fictional wedding.",
  },
  {
    id: "family",
    title: "Can my partner and family help plan our wedding?",
    answer:
      "Yes. The wedding owner can invite a partner or family members by email. Once they accept, their role determines what they can view and change.",
  },
  {
    id: "events",
    title: "Can I have different guest lists for different ceremonies?",
    answer:
      "Yes. You can invite different people to the Haldi, Sangeet, wedding and reception. Each ceremony has its own guest list and confirmed headcount.",
  },
  {
    id: "accounts",
    title: "Do my guests need to create an account?",
    answer:
      "No. Each guest can open their personal invitation link in a browser, reply for their party and update their response for each ceremony until the RSVP deadline.",
  },
  {
    id: "sharing",
    title: "Can I share invitation links through WhatsApp?",
    answer:
      "Yes. Copy each guest’s personal link and send it to them directly in WhatsApp. Anyone with that link can access the invitation, so avoid posting it in a group chat.",
  },
  {
    id: "privacy",
    title: "Who can access my wedding details and photographs?",
    answer:
      "Only accepted members can access your planning workspace. Details you publish on your wedding website are public. Photos in a private gallery can be viewed and downloaded by anyone with the gallery link, including people it’s forwarded to. You can revoke or replace that link.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="border-t border-line bg-white py-16 lg:py-28">
      <div className="page-width max-w-[840px]">
        <h2 className="section-heading mb-6 text-forest lg:mb-12">
          A few things you might be wondering.
        </h2>
        <Accordion type="single" defaultValue="about" collapsible className="border-t border-line">
          {questions.map(({ id, title, answer }) => (
            <AccordionItem key={id} value={id} title={title}>
              {answer}
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
