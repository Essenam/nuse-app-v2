// NDA splash that investors must accept before seeing the demo. Captured server-side via the
// validate-demo-code function so we have a timestamped audit record per code.

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ShieldCheck } from 'lucide-react';

interface DemoNdaGateProps {
  investorName: string;
  onAccept: () => void;
}

export default function DemoNdaGate({ investorName, onAccept }: DemoNdaGateProps) {
  const [typedName, setTypedName] = useState('');

  // Loose match: case-insensitive, ignore extra spaces. Investors don't need to type accents perfectly.
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
  const matches = typedName.length > 2 && norm(typedName) === norm(investorName);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardContent className="pt-6 space-y-4">
          <div className="flex justify-center">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
              <ShieldCheck className="w-7 h-7 text-primary" />
            </div>
          </div>

          <div className="text-center space-y-1">
            <h1 className="text-xl font-bold">Confidential Investor Preview</h1>
            <p className="text-sm text-muted-foreground">NUSE — for {investorName}</p>
          </div>

          <div className="text-sm text-muted-foreground space-y-2 bg-muted/40 rounded-lg p-3 max-h-56 overflow-y-auto">
            <p>By proceeding, you agree that:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>This preview is shared in confidence and contains proprietary product, design, and business information.</li>
              <li>You will not reproduce, redistribute, screenshot, screen-record, or share access to this preview without written consent.</li>
              <li>All data shown is illustrative — no real user data is exposed.</li>
              <li>Your access can be revoked at any time and is logged for audit purposes.</li>
              <li>Any leaked screenshot will be traceable back to your unique invitation.</li>
            </ul>
          </div>

          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">
              Type your name <span className="font-semibold text-foreground">({investorName})</span> to accept
            </label>
            <Input
              value={typedName}
              onChange={(e) => setTypedName(e.target.value)}
              placeholder={investorName}
              className="h-10"
              autoFocus
            />
          </div>

          <Button onClick={onAccept} disabled={!matches} className="w-full h-11">
            I agree — show me the preview
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
