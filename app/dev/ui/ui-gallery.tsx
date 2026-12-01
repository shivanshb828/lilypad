"use client";

import { useState } from "react";
import {
  Button,
  Card,
  CardBody,
  CardFooter,
  CardTitle,
  DateRangePicker,
  Field,
  Input,
  Modal,
  Select,
  Sheet,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tag,
  Textarea,
  useToast,
  type DateRange,
} from "@/components/ui";

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border py-12">
      <h2 className="font-display text-display-sm">{title}</h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export function UiGallery() {
  const { toast } = useToast();
  const [range, setRange] = useState<DateRange | undefined>();
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <main className="container-site py-12">
      <p className="eyebrow">components/ui</p>
      <h1 className="mt-3 font-display text-display-lg">UI components</h1>

      <Block title="Type scale">
        <div className="space-y-4">
          <p className="font-display text-display-2xl">Display 2xl</p>
          <p className="font-display text-display-xl">Display xl</p>
          <p className="font-display text-display-lg">Display lg</p>
          <p className="font-display text-display-md">Display md</p>
          <p className="font-display text-display-sm">Display sm</p>
          <p className="text-lead">
            Lead: Lilypad holds your deposit and first month until you have moved in.
          </p>
          <p>
            Body: Every host is a verified student. Every intern is verified by a company or a .edu.
          </p>
          <p className="text-caption text-muted">
            Caption: Street address is shown after the host accepts.
          </p>
          <p className="eyebrow">Eyebrow label</p>
        </div>
      </Block>

      <Block title="Palette">
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {[
            ["pond-ink", "bg-pond-ink text-white"],
            ["pad-deep", "bg-pad-deep text-white"],
            ["pad", "bg-pad text-white"],
            ["pad-mist", "bg-pad-mist text-pond-ink"],
            ["lotus", "bg-lotus text-pond-ink"],
            ["lotus-deep", "bg-lotus-deep text-white"],
            ["petal", "bg-petal text-pond-ink"],
            ["water", "bg-water text-pond-ink border border-border"],
            ["moss-200", "bg-moss-200 text-pond-ink"],
            ["moss-600", "bg-moss-600 text-white"],
          ].map(([name, cls]) => (
            <li key={name} className={`rounded-sm p-4 text-sm ${cls}`}>
              {name}
            </li>
          ))}
        </ul>
      </Block>

      <Block title="Button">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="link">Link</Button>
          <Button variant="danger">Danger</Button>
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
          <Button disabled>Disabled</Button>
        </div>
      </Block>

      <Block title="Input, Textarea, Select, DateRangePicker">
        <div className="grid max-w-2xl gap-5">
          <Field label="Email" hint="Use your .edu address." required>
            {(c) => <Input {...c} type="email" placeholder="you@ucla.edu" />}
          </Field>
          <Field label="Monthly rent" error="Enter a whole-dollar amount.">
            {(c) => <Input {...c} inputMode="numeric" placeholder="1850" />}
          </Field>
          <Field label="House rules">
            {(c) => <Textarea {...c} placeholder="No overnight guests on weeknights." />}
          </Field>
          <Field label="Room type">
            {(c) => (
              <Select
                {...c}
                placeholder="Choose"
                options={[
                  { value: "entire_place", label: "Entire place" },
                  { value: "private_room", label: "Private room" },
                  { value: "shared_room", label: "Shared room" },
                ]}
              />
            )}
          </Field>
          <Field label="Dates">
            {(c) => <DateRangePicker {...c} value={range} onChange={setRange} />}
          </Field>
        </div>
      </Block>

      <Block title="Card and Tag">
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardBody>
              <CardTitle>Payment held</CardTitle>
              <p className="mt-2 text-sm text-muted">
                Released 48 hours after move-in, or when you confirm.
              </p>
              <div className="mt-4 flex gap-2">
                <Tag>Deposit</Tag>
                <Tag tone="green">Verified intern</Tag>
                <Tag tone="pink">Women only</Tag>
              </div>
            </CardBody>
            <CardFooter>
              <Button size="sm">Confirm move-in</Button>
              <Button size="sm" variant="ghost">
                Open a dispute
              </Button>
            </CardFooter>
          </Card>
        </div>
      </Block>

      <Block title="Tabs">
        <Tabs defaultValue="tenant">
          <TabsList>
            <TabsTrigger value="tenant">Tenant</TabsTrigger>
            <TabsTrigger value="host">Host</TabsTrigger>
            <TabsTrigger value="employer">Employer</TabsTrigger>
          </TabsList>
          <TabsContent value="tenant">
            You pay through Lilypad. Funds are held until move-in.
          </TabsContent>
          <TabsContent value="host">You get paid after the tenant confirms move-in.</TabsContent>
          <TabsContent value="employer">You see placement counts, never addresses.</TabsContent>
        </Tabs>
      </Block>

      <Block title="Modal, Sheet, Toast">
        <div className="flex flex-wrap gap-3">
          <Modal
            open={modalOpen}
            onOpenChange={setModalOpen}
            trigger={<Button variant="secondary">Open modal</Button>}
            title="Confirm move-in"
            description="This releases the deposit and first month to your host."
            footer={
              <>
                <Button variant="ghost" onClick={() => setModalOpen(false)}>
                  Not yet
                </Button>
                <Button
                  onClick={() => {
                    setModalOpen(false);
                    toast({
                      title: "Move-in confirmed",
                      description: "Funds will reach the host in 2 business days.",
                      variant: "success",
                    });
                  }}
                >
                  I have moved in
                </Button>
              </>
            }
          >
            <p className="text-sm text-muted">
              Only confirm once you have the keys and the place matches the listing.
            </p>
          </Modal>
          <Sheet
            trigger={<Button variant="secondary">Open sheet</Button>}
            title="Filters"
            description="Narrow the list."
          >
            <div className="grid gap-4">
              <Field label="Max rent">{(c) => <Input {...c} placeholder="2200" />}</Field>
              <Field label="Dates">{(c) => <DateRangePicker {...c} numberOfMonths={1} />}</Field>
            </div>
          </Sheet>
          <Button
            variant="secondary"
            onClick={() =>
              toast({ title: "Saved", description: "Listing added to your saved list." })
            }
          >
            Show toast
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              toast({
                title: "Payment failed",
                description: "Your card was declined.",
                variant: "error",
              })
            }
          >
            Show error toast
          </Button>
        </div>
      </Block>
    </main>
  );
}
